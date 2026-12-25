package io.github.victorgeiger.guildswarmai;

import android.content.Intent;
import android.net.Uri;
import android.os.SystemClock;
import android.util.Base64;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** One browser authorisation, with a short-lived callback on the phone's loopback only. */
final class RouterLogin implements Runnable {
  final Bridge host;
  final String request;
  volatile ServerSocket server;
  volatile boolean cancelled;
  volatile HttpsURLConnection exchangeConnection;
  int exchangeStatus;
  boolean missingCode;
  RouterLogin(Bridge b,String id){host=b;request=id;}
  void cancel(){
    cancelled=true;
    HttpsURLConnection pending=exchangeConnection;
    if(pending!=null)new Thread(pending::disconnect).start();
    try{if(server!=null)server.close();}catch(IOException ignored){}
  }
  static String encode(byte[] data){
    return Base64.encodeToString(data,Base64.NO_WRAP|Base64.NO_PADDING|Base64.URL_SAFE);
  }
  static String nonce(){
    byte[] data=new byte[32];new SecureRandom().nextBytes(data);return encode(data);
  }
  String callback(ServerSocket listener,String state)throws Exception{
    long until=SystemClock.elapsedRealtime()+300000;
    while(!cancelled&&SystemClock.elapsedRealtime()<until){
      listener.setSoTimeout((int)Math.max(1,until-SystemClock.elapsedRealtime()));
      try(Socket socket=listener.accept()){
        socket.setSoTimeout(2000);
        InputStream in=socket.getInputStream();
        StringBuilder line=new StringBuilder();
        for(int i=0;i<8192&&SystemClock.elapsedRealtime()<until;i++){
          int ch=in.read();if(ch<0||ch==13||ch==10)break;line.append((char)ch);
        }
        String[] parts=line.toString().split(" ");
        if(parts.length!=3||!"GET".equals(parts[0])||!parts[1].startsWith("/guild?"))continue;
        Uri query=Uri.parse("http://localhost"+parts[1]);
        if(!state.equals(query.getQueryParameter("state")))continue;
        String code=query.getQueryParameter("code");
        // Once validated, the callback belongs to this attempt. A browser
        // disconnect while draining headers must never discard its code.
        try{
        // The request line consumed the first carriage return.
        int matched=1;
        String end="\r\n\r\n";
        for(int j=0;j<16384&&matched<4&&SystemClock.elapsedRealtime()<until;j++){
          int ch=in.read();if(ch<0)break;
          matched=ch==end.charAt(matched)?matched+1:(ch==13?1:0);
        }
        socket.getOutputStream().write(Bridge.rawBytes("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n<!doctype html><meta name=viewport content='width=device-width'><title>GuildSwarmAI</title><h2>Returning to GuildSwarmAI</h2><p><a href='intent://return/openrouter#Intent;scheme=guildswarmai;package=io.github.victorgeiger.guildswarmai;end'>Return to GuildSwarmAI</a></p><p>If your browser blocks opening apps, switch back manually.</p><script>location.replace(document.links[0].href)</script>"));
        }catch(IOException browserClosed){/* The browser can switch apps before reading the response. */}
        if(code==null||code.isEmpty()){missingCode=true;throw new IOException();}
        if(cancelled)throw new IOException();
        return code;
      }catch(SocketTimeoutException | SocketException ignored){if(cancelled)throw new IOException();}
    }
    throw new IOException();
  }
  String exchange(String code,String verifier)throws Exception{
    HttpsURLConnection c=(HttpsURLConnection)new URL("https://openrouter.ai/api/v1/auth/keys").openConnection();
    try{
      exchangeConnection=c;
      if(cancelled)throw new IOException();
      c.setUseCaches(false);
      c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(30000);
      c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
      byte[] payload=Bridge.rawBytes(new JSONObject().put("code",code).put("code_verifier",verifier).put("code_challenge_method","S256").toString());
      c.setFixedLengthStreamingMode(payload.length);
      try(OutputStream stream=c.getOutputStream()){stream.write(payload);}
      int status=exchangeStatus=c.getResponseCode();
      if(status<200||status>=300)throw new IOException("HTTP "+status);
      String key=new JSONObject(Provider.read(c.getInputStream(),65536)).getString("key");
      if(!key.startsWith("sk-or-"))throw new IOException();
      return key;
    }finally{exchangeConnection=null;c.disconnect();}
  }
  public void run(){
    String result=null;boolean returned=false;
    try{
      String verifier=nonce(),state=nonce();
      String challenge=encode(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII)));
      String code;
      try(ServerSocket listener=new ServerSocket(0,4,InetAddress.getByName("127.0.0.1"))){
        server=listener;
        Uri url=Uri.parse("https://openrouter.ai/auth").buildUpon()
          .appendQueryParameter("callback_url","http://localhost:"+listener.getLocalPort()+"/guild")
          .appendQueryParameter("state",state).appendQueryParameter("key_label","GuildSwarmAI")
          .appendQueryParameter("code_challenge",challenge).appendQueryParameter("code_challenge_method","S256").build();
        host.app.runOnUiThread(()->{
          if(!cancelled)try{host.app.startActivity(new Intent(Intent.ACTION_VIEW,url));}catch(Exception e){cancel();}
        });
        if(cancelled)throw new IOException();
        code=callback(listener,state);returned=true;
      }
      if(!cancelled)result=exchange(code,verifier);
    }catch(Exception ignored){}
    final String received=result;
    final String failure=missingCode?"Browser returned without an authorisation code. Start sign-in again.":
      !returned?"No valid browser return. Retry or use a manual key.":
      exchangeStatus>0?"OpenRouter key exchange failed (HTTP "+exchangeStatus+"). Start sign-in again or use a manual key.":
      "Browser returned but OpenRouter could not be reached. Check your connection and retry.";
    host.app.runOnUiThread(()->{
      if(host.login!=this)return;
      host.login=null;
      if(cancelled||received==null){host.reply(request,"",cancelled?"Sign-in cancelled":failure);return;}
      try{host.reply(request,host.key("OpenRouter",received),"");}
      catch(Exception e){host.reply(request,"","Could not save key.");}
    });
  }
}
