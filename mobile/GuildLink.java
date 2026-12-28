package io.github.victorgeiger.guildswarmai;

import java.net.Proxy;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import javax.net.ssl.*;
import org.json.JSONObject;

/** A paired route pins one leaf certificate, including when changing networks. */
final class GuildLink {
  static boolean address(String host,boolean tail){
    if(!host.matches("[0-9]{1,3}([.][0-9]{1,3}){3}"))return false;
    String[] parts=host.split("[.]");
    for(String s:parts)if(Integer.parseInt(s)>255||(s.startsWith("0")&&s.length()>1))return false;
    int a=Integer.parseInt(parts[0]),b=Integer.parseInt(parts[1]);
    return tail?a==100&&b>=64&&b<=127:a==10||a==172&&b>=16&&b<=31||a==192&&b==168;
  }
  static String hex(byte[] bytes){
    StringBuilder s=new StringBuilder();
    for(byte b:bytes)s.append(Integer.toHexString((b&255)+256).substring(1));
    return s.toString();
  }
  static String digest(byte[] b)throws Exception{return hex(MessageDigest.getInstance("SHA-256").digest(b));}
  final String home,tail,pin,token;
  String mode;
  GuildLink(String key)throws Exception{
    JSONObject v=new JSONObject(key);
    home=v.getString("home");tail=v.getString("tail");pin=v.getString("pin");token=v.getString("token");mode=v.optString("mode","Auto");
    if(!address(home,false)||!tail.equals("-")&&!address(tail,true)||!pin.matches("[a-f0-9]{64}")||!token.matches("[a-f0-9]{64}"))
      throw new IllegalArgumentException();
  }
  static GuildLink create(String[] parts)throws Exception{
    byte[] secret=new byte[32];new SecureRandom().nextBytes(secret);
    return new GuildLink(new JSONObject().put("home",parts[0]).put("tail",parts[1]).put("pin",parts[2]).put("token",hex(secret)).toString());
  }
  String key(String host)throws Exception{
    return new JSONObject().put("home",home).put("tail",tail).put("pin",pin).put("token",token).put("mode",mode).put("host",host).toString();
  }
  String code()throws Exception{return digest(token.getBytes(StandardCharsets.US_ASCII)).substring(0,8).toUpperCase(java.util.Locale.ROOT);}
  private void verify(X509Certificate cert)throws CertificateException{
    try{
      cert.checkValidity();
      if(!digest(cert.getEncoded()).equals(pin))throw new CertificateException();
    }catch(Exception e){throw new CertificateException("Unrecognised bridge",e);}
  }
  HttpsURLConnection connect(String host,String path)throws Exception{
    if(!host.equals(home)&&(!host.equals(tail)||tail.equals("-")))throw new IllegalArgumentException();
    SSLContext tls=SSLContext.getInstance("TLS");
    tls.init(null,new TrustManager[]{new X509TrustManager(){
      public X509Certificate[] getAcceptedIssuers(){return new X509Certificate[0];}
      public void checkClientTrusted(X509Certificate[] chain,String type)throws CertificateException{throw new CertificateException();}
      public void checkServerTrusted(X509Certificate[] chain,String type)throws CertificateException{
        if(chain==null||chain.length==0)throw new CertificateException();
        verify(chain[0]);
      }
    }},null);
    HttpsURLConnection c=(HttpsURLConnection)new URL("https://"+host+":43827"+path).openConnection(Proxy.NO_PROXY);
    c.setSSLSocketFactory(tls.getSocketFactory());
    c.setHostnameVerifier((hostname,session)->{
      try{verify((X509Certificate)session.getPeerCertificates()[0]);return hostname.equals(host);}
      catch(Exception e){return false;}
    });
    c.setUseCaches(false);c.setInstanceFollowRedirects(false);
    c.setConnectTimeout(3000);c.setReadTimeout(path.equals("/pair")?90000:path.equals("/health")?3500:path.equals("/api/tags")?20000:120000);
    c.setRequestProperty("Authorization","Bearer "+token);
    return c;
  }
  String select(boolean wifi,String ticket)throws Exception{
    for(String host:new String[]{home,tail}){
      if(host.equals("-")||host.equals(home)&&(!wifi||mode.equals("Tailscale only"))||host.equals(tail)&&mode.equals("Home only"))continue;
      HttpsURLConnection c=connect(host,ticket==null?"/health":"/pair");
      try{
        if(ticket!=null)c.setRequestProperty("X-Guild-Ticket",ticket);
        if(c.getResponseCode()==204)return host;
        break;
      }catch(java.io.IOException e){/* Try only the other verified route, before sending any prompt. */}
      finally{c.disconnect();}
    }
    throw new Provider.Failure("Bridge unavailable. Check your network, PC and pairing. No prompt was sent.");
  }
}
