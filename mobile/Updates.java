package io.github.victorgeiger.guildswarmai;

import android.content.*;
import android.content.pm.*;
import android.util.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.*;
import java.util.Arrays;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

final class Updates {
  static final String REPO="VictorGeiger/GuildSwarmAI";
  static final int MAX=160*1024*1024;
  static JSONObject offer;
  static String base;
  static byte[] get(String url,int limit)throws Exception{
    ByteArrayOutputStream data=new ByteArrayOutputStream();
    transfer(url,data,limit);return data.toByteArray();
  }
  static void transfer(String url,OutputStream dest,int limit)throws Exception{
    for(int redirects=0;redirects<=4;redirects++){
      URL u=new URL(url);
      String host=u.getHost();
      if(!"https".equals(u.getProtocol())||!(host.equals("api.github.com")||host.equals("github.com")||
          host.equals("release-assets.githubusercontent.com")||host.equals("objects.githubusercontent.com")))throw new IOException();
      HttpsURLConnection c=(HttpsURLConnection)u.openConnection();
      c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(20000);
      c.setRequestProperty("User-Agent","GuildSwarmAI-updates");
      try{
        int code=c.getResponseCode();
        if(code>=300&&code<400){url=c.getHeaderField("Location");continue;}
        if(code!=200)throw new IOException();
        try(InputStream in=c.getInputStream()){
          byte[] buf=new byte[32768];int n;
          while((n=in.read(buf))!=-1){if((limit-=n)<0)throw new IOException();dest.write(buf,0,n);}
        }
        return;
      }finally{c.disconnect();}
    }
    throw new IOException();
  }
  static byte[] signer(PackageInfo p)throws Exception{
    if(p==null||p.signingInfo==null||p.signingInfo.getApkContentsSigners().length!=1)throw new IOException();
    return p.signingInfo.getApkContentsSigners()[0].toByteArray();
  }
  static String digest(File file)throws Exception{
    MessageDigest d=MessageDigest.getInstance("SHA-256");
    try(InputStream in=new FileInputStream(file)){
      byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)d.update(b,0,n);
    }
    StringBuilder hex=new StringBuilder();
    for(byte b:d.digest())hex.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
    return hex.toString();
  }
  static synchronized String work(Bridge b,JSONObject q,String op)throws Exception{
    Main app=b.app;
    PackageManager pm=app.getPackageManager();
    PackageInfo current=pm.getPackageInfo(app.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
    File apk=UpdateFile.apk(app);
    AtomicFile backup=new AtomicFile(new File(app.getFilesDir(),"before-update.json"));
    if(op.equals("updateRecovery"))return new String(backup.readFully(),StandardCharsets.UTF_8);
    if(op.equals("updateCheck")){
      offer=null;
      JSONArray list=new JSONArray(new String(get("https://api.github.com/repos/"+REPO+"/releases?per_page=30",2097152),StandardCharsets.UTF_8));
      PublicKey key=CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(signer(current))).getPublicKey();
      long highest=current.getLongVersionCode();
      for(int i=0;i<list.length();i++){
        JSONObject rel=list.getJSONObject(i);String tag=rel.getString("tag_name");
        if(rel.optBoolean("draft")||!tag.matches("v[0-9]+[.][0-9]+[.][0-9]+(-exp[.][0-9]+)?"))continue;
        JSONArray assets=rel.getJSONArray("assets");boolean found=false;
        for(int j=0;j<assets.length();j++)if("android-update.json".equals(assets.getJSONObject(j).getString("name")))found=true;
        if(!found)continue;
        String root="https://github.com/"+REPO+"/releases/download/"+tag+"/";
        JSONObject wrapper=new JSONObject(new String(get(root+"android-update.json",32768),StandardCharsets.UTF_8));
        byte[] raw=Base64.decode(wrapper.getString("payload"),Base64.DEFAULT);
        java.security.Signature s=java.security.Signature.getInstance("SHA256withRSA");
        s.initVerify(key);s.update(raw);
        if(!s.verify(Base64.decode(wrapper.getString("signature"),Base64.DEFAULT)))throw new IOException();
        JSONObject m=new JSONObject(new String(raw,StandardCharsets.UTF_8));
        if(!"android".equals(m.getString("platform"))||!tag.equals("v"+m.getString("version"))||
           !m.getString("sha256").matches("[0-9a-f]{64}")||m.getBoolean("experimental")!=tag.contains("-exp."))throw new IOException();
        if(!q.optBoolean("experimental")&&m.getBoolean("experimental"))continue;
        if(m.getLong("code")>highest){highest=m.getLong("code");offer=m;base=root;}
      }
      return offer==null?"null":offer.toString();
    }
    if(offer==null||!offer.getString("sha256").equals(q.getString("sha256")))throw new IOException();
    if(op.equals("updateDownload")){
      File tmp=new File(app.getCacheDir(),"upgrade.part");
      try{
        try(OutputStream dest=new FileOutputStream(tmp)){transfer(base+"GuildSwarmAI.apk",dest,MAX);}
        if(!digest(tmp).equals(offer.getString("sha256"))||!tmp.renameTo(apk))throw new IOException();
      }finally{tmp.delete();}
    }
    if(!digest(apk).equals(offer.getString("sha256")))throw new IOException();
    PackageInfo next=pm.getPackageArchiveInfo(apk.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
    if(!Arrays.equals(signer(next),signer(current))||!current.packageName.equals(next.packageName)||
       next.getLongVersionCode()!=offer.getLong("code")||next.getLongVersionCode()<=current.getLongVersionCode()||
       !offer.getString("version").split("-")[0].equals(next.versionName))throw new IOException();
    if(op.equals("updateInstall")){
      byte[] bytes=Bridge.rawBytes(q.getString("backup"));
      if(bytes.length>16777216||b.active!=null)throw new IOException();
      FileOutputStream out=backup.startWrite();
      try{out.write(bytes);backup.finishWrite(out);}catch(Exception e){backup.failWrite(out);throw e;}
      if(!Arrays.equals(bytes,backup.readFully()))throw new IOException();
      app.runOnUiThread(()->{
        try{
          if(b.active!=null||app.isFinishing())throw new IOException();
          app.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(UpdateFile.URI,"application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        }catch(Exception e){b.toast("Installer unavailable. Check Install unknown apps access.");}
      });
    }
    return "ok";
  }
  static boolean handle(Bridge b,JSONObject q,String op,String id){
    if(!op.matches("update(Check|Download|Install|Recovery)"))return false;
    b.network.execute(()->{
      try{b.reply(id,work(b,q,op),"");}
      catch(Exception e){b.reply(id,"",op.equals("updateRecovery")?"No recovery copy available.":"Update stopped. Check connection, storage and release verification.");}
    });return true;
  }
}
