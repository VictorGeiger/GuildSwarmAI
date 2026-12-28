package io.github.victorgeiger.guildswarmai;
import java.io.*;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

// Only these services can receive network requests. No arbitrary host, cookies or redirects.
final class Research {
 static String read(JSONObject q)throws Exception{
  String route=q.getString("route"),query=q.getString("query");
  if(query.length()>2048||!query.matches("[A-Za-z0-9%_.!~*'()\\-]+"))throw new IOException();
  boolean free=route.equals("duck");
  String base=free?"https://html.duckduckgo.com/html/?q=":route.equals("search")?"https://s.jina.ai/?q=":"https://r.jina.ai/";
  if(route.equals("read")){
   query=java.net.URLDecoder.decode(query,"UTF-8");
   if(!query.matches("https://[a-zA-Z0-9.-]+/[^\\s\\p{Cntrl}]*"))throw new IOException();
  }else if(!free&&!route.equals("search"))throw new IOException();
  HttpsURLConnection c=(HttpsURLConnection)new URL(base+query).openConnection();
  c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(18000);
  c.setRequestProperty("User-Agent","GuildSwarmAI/0.13");
  String token=q.optString("token");
  if(!free&&token.matches("[A-Za-z0-9._-]{8,256}"))c.setRequestProperty("Authorization","Bearer "+token);
  try{
   if(c.getResponseCode()!=200)throw new IOException();
   ByteArrayOutputStream out=new ByteArrayOutputStream();
   try(InputStream in=c.getInputStream()){
    byte[] buf=new byte[8192];int n;long until=android.os.SystemClock.elapsedRealtime()+22000;
    while(out.size()<220000&&(n=in.read(buf))>0){
     if(android.os.SystemClock.elapsedRealtime()>until)throw new IOException();
     out.write(buf,0,n);
    }
   }
   return out.toString("UTF-8");
  }finally{c.disconnect();}
 }
}
