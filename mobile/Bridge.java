package io.github.victorgeiger.guildswarmai;
import io.github.victorgeiger.guildswarmai.Provider.Failure;
import android.app.*;
import android.content.*;
import android.webkit.*;
import android.widget.*;
import android.net.Uri;
import android.security.keystore.*;
import android.util.Base64;
import org.json.*;
import java.util.concurrent.*;
import java.io.*;
import java.net.*;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;

final class Bridge {
  final Main app;
  final LinkSettings link=new LinkSettings(this);
  final SharedPreferences prefs;
  final ExecutorService io=Executors.newSingleThreadExecutor();
  WebMessagePort port;
  final ExecutorService network=Executors.newFixedThreadPool(2);
  final ExecutorService catalog=Executors.newSingleThreadExecutor();
  volatile Chat active;
  final class Chat implements Provider.Stream {
    final String id;
    volatile HttpsURLConnection connection;
    Chat(String id){this.id=id;}
    public void check() throws Failure {if(active!=this)throw new Failure("Stopped");}
    public void connect(HttpsURLConnection c) throws Failure {connection=c;check();}
    public void delta(String text) throws Failure {
      check();
      app.runOnUiThread(()->{
        if(active==this&&port!=null)try{
          port.postMessage(new WebMessage(new JSONObject().put("id",id).put("delta",text).toString()));
        }catch(Exception ignored){}
      });
    }
    void finish(String value,String error){
      app.runOnUiThread(()->{
        if(active!=this)return;
        active=null;reply(id,value,error);
      });
    }
  }
  void cancel(){
    Chat task=active;
    if(task==null)return;
    active=null;
    reply(task.id,"","Stopped");
    HttpsURLConnection old=task.connection;
    if(old!=null)new Thread(old::disconnect).start();
  }
  String fileId,export; JSONObject binary;
  volatile String currentProject="";
  final Dictation voice;
  RouterLogin login;
  final DeviceSources devices;final ProjectFolder folders;
  Bridge(Main a){app=a;folders=new ProjectFolder(this);devices=new DeviceSources(this);voice=new Dictation(this);prefs=a.getSharedPreferences("providers",0);}
  void attach(WebView web){
    cancel();if(port!=null)port.close();
    WebMessagePort[] pair=web.createWebMessageChannel();
    port=pair[0];
    port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
      public void onMessage(WebMessagePort p,WebMessage msg){
        try{receive(new JSONObject(msg.getData()));}catch(Exception e){toast("Unable to process action");}
      }
    });
    web.postWebMessage(new WebMessage("mobile",new WebMessagePort[]{pair[1]}),Uri.parse("https://appassets.androidplatform.net"));
  }
  void toast(String s){Toast.makeText(app,s,Toast.LENGTH_SHORT).show();}
  void reply(String id,String value,String error){
    app.runOnUiThread(()->{try{
      if(port!=null)port.postMessage(new WebMessage(new JSONObject().put("id",id).put("value",value).put("error",error).toString()));
    }catch(Exception ignored){}});
  }
  SecretKey secret() throws Exception{
    KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
    if(store.containsAlias("mobile"))return (SecretKey)store.getKey("mobile",null);
    KeyGenerator gen=KeyGenerator.getInstance("AES","AndroidKeyStore");
    gen.init(new KeyGenParameterSpec.Builder("mobile",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
    return gen.generateKey();
  }
  synchronized String key(String p,String raw)throws Exception{
    Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
    if(raw!=null){
      c.init(Cipher.ENCRYPT_MODE,secret());c.updateAAD(rawBytes(p));
      String enc=Base64.encodeToString(c.getIV(),2)+"."+Base64.encodeToString(c.doFinal(rawBytes(raw)),2);
      if(!prefs.edit().putString(p,enc).commit())throw new IOException();
      return "saved";
    }
    String[] s=prefs.getString(p,"").split("[.]");
    c.init(Cipher.DECRYPT_MODE,secret(),new GCMParameterSpec(128,Base64.decode(s[0],2)));
    c.updateAAD(rawBytes(p));return new String(c.doFinal(Base64.decode(s[1],2)),StandardCharsets.UTF_8);
  }
  static byte[] rawBytes(String s){return s.getBytes(StandardCharsets.UTF_8);}
  void receive(JSONObject q)throws Exception{
    String id=q.getString("id"),op=q.getString("op"),p=q.optString("provider");
    currentProject=q.optString("workspaceId","");
    if(op.equals("research")){
      network.execute(()->{try{reply(id,Research.read(q),"");}catch(Research.Failure e){reply(id,"",e.getMessage());}
       catch(SocketTimeoutException e){reply(id,"","RESEARCH TIMEOUT");}
       catch(Exception e){reply(id,"","RESEARCH NETWORK");}});return;
    }
    if(Updates.handle(this,q,op,id))return;
    if(op.equals("guildLink")){link.action(id,q);return;}
    if(folders.handle(q,op,id))return;
    if(devices.handle(q,op,id))return;
    if(op.equals("source")){
      try{new Sources(this,q).start(q);}catch(Exception ex){reply(id,"","Check the project and HTTPS server address.");}return;
    }
    if(op.equals("listen")){voice.start(id,q.optBoolean("system"));return;}
    if(op.equals("pauseSpeech")){voice.pause();reply(id,"","");return;}
    if(op.equals("silence")){voice.cancel();reply(id,"","");return;}
    if(op.equals("stop")){if(!q.has("target")||(active!=null&&active.id.equals(q.optString("target"))))cancel();reply(id,"","");return;}
    if(op.equals("learn")){
      String[] docs={"https://www.lean.org/lexicon-terms/5-whys/","https://www.designcouncil.org.uk/resources/the-double-diamond/","https://agilealliance.org/glossary/given-when-then/","https://www.atlassian.com/team-playbook/plays/daci","https://www.designcouncil.org.uk/resources/the-double-diamond/","https://www.learningscientists.org/retrieval-practice","https://www.lean.org/lexicon-terms/pdca/","https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-09","https://www.gov.uk/government/publications/a-guide-to-red-teaming","https://owl.purdue.edu/owl/general_writing/the_writing_process/proofreading/steps_for_revising.html","https://www.fca.org.uk/investsmart/5-smart-investment-checks"};
      int index=q.optInt("index",-1);
      if(index<0||index>=docs.length){reply(id,"","Unknown guide");return;}
      try{app.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(docs[index])));reply(id,"","");}
      catch(Exception ex){reply(id,"","Browser unavailable");}
      return;
    }
    if(op.equals("artModels")){
      if(!"OpenAI".equals(p)||!prefs.contains(p)){reply(id,"[]","");return;}
      catalog.execute(()->{try{reply(id,Workshop.artModels(p,key(p,null)),"");}
        catch(Exception ex){reply(id,"","Model catalogue unavailable.");}});return;
    }
    if(op.equals("generate")){
      if(!"OpenAI".equals(p)||!prefs.contains(p)){reply(id,"","Choose a supported image provider with a saved key.");return;}
      network.execute(()->{try{reply(id,Workshop.generate(q,key(p,null)),"");}
        catch(Provider.Failure e){reply(id,"",e.getMessage());}
        catch(Exception e){reply(id,"","Image unavailable. Check OpenAI API billing, model access, quota and connection.");}});return;
    }
    if(op.equals("page")){
      io.execute(()->{try{reply(id,Workshop.preview(q),"");}catch(Exception e){reply(id,"","PDF preview unavailable.");}});return;
    }
    if(op.equals("publish")){
      if(!currentProject.matches("[a-zA-Z0-9-]{1,64}")){reply(id,"","Reopen this project to export.");return;}
      if(fileId!=null){reply(id,"","File picker busy");return;}
      String name=q.optString("name");
      if(!name.matches("[a-zA-Z0-9_.@+-][a-zA-Z0-9_.@+ -]{0,150}")||name.equals(".")||name.equals("..")){reply(id,"","Check filename");return;}
      fileId=id;binary=q;
      try{app.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
         .setType(Workshop.mime(q)).putExtra(Intent.EXTRA_TITLE,name),51);}
      catch(Exception ex){fileId=null;binary=null;reply(id,"","File picker unavailable");}
      return;
    }
    boolean photo=op.equals("image"),doc=op.equals("document");
    if(photo||doc||op.equals("backup")||op.equals("restore")||op.equals("attach")){
      if(fileId!=null){reply(id,"","File picker busy");return;}
      fileId=id;export=q.optString("text");boolean save=doc||op.equals("backup");
      Intent i=new Intent(save?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
      String name=q.optString("name","");
      if(!name.matches("[A-Za-z0-9_-][A-Za-z0-9 _.-]{0,110}[.](txt|md|csv|json|html)"))name="GuildSwarmAI-deliverable.txt";
      i.setType(doc&&name.endsWith(".csv")?"text/csv":doc&&name.endsWith(".json")?"application/json":
        doc&&name.endsWith(".html")?"text/html":doc&&name.endsWith(".md")?"text/markdown":photo?"image/*":doc?"text/plain":op.equals("attach")?"text/*":"application/json");
      if(save)i.putExtra(Intent.EXTRA_TITLE,doc?name:"GuildSwarmAI-backup.json");
      if(photo&&android.os.Build.VERSION.SDK_INT>=33)i=new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES).setType("image/*");
      try{app.startActivityForResult(i,save?51:photo?54:op.equals("attach")?53:52);}
      catch(Exception ex){fileId=null;reply(id,"","File picker unavailable");}
      return;
    }
    boolean local=p.equals("Ollama");
    if(op.equals("routerCancel")){
      RouterLogin old=login;login=null;
      if(old!=null){old.cancel();reply(old.request,"","Sign-in cancelled");}
      reply(id,"","");return;
    }
    if(op.equals("routerLogin")&&p.equals("OpenRouter")){
      if(login!=null){reply(id,"","Sign-in already pending");return;}
      login=new RouterLogin(this,id);
      network.execute(login);return;
    }
    if(!local&&Provider.endpoint(p,false)==null){reply(id,"","Choose a provider");return;}
    if(op.equals("link")){
      boolean price="pricing".equals(q.optString("kind"));
      String address;
      switch(p){
        case "Gemini": address=price?"https://ai.google.dev/gemini-api/docs/pricing":"https://aistudio.google.com/apikey";break;
        case "DeepSeek": address=price?"https://api-docs.deepseek.com/quick_start/pricing/":"https://platform.deepseek.com/api_keys";break;
        case "OpenAI": address=price?"https://developers.openai.com/api/docs/pricing/":"https://platform.openai.com/api-keys";break;
        case "Anthropic": address=price?"https://platform.claude.com/docs/en/about-claude/pricing":"https://platform.claude.com/settings/keys";break;
        case "Grok": address=price?"https://docs.grok.com/developers/pricing":"https://console.x.ai/";break;
        case "Ollama Cloud": address=price?"https://ollama.com/pricing":"https://ollama.com/settings/keys";break;
        case "OpenRouter": address=price?"https://openrouter.ai/models":"https://openrouter.ai/settings/keys";break;
        default: return;
      }
      try{app.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(address)));reply(id,"","");}
      catch(Exception e){reply(id,"","Browser unavailable");}
      return;
    }
    if(op.equals("status")){reply(id,prefs.contains(p)?"saved":"","");return;}
    if(op.equals("key")){
      if("OpenRouter".equals(p)&&login!=null){reply(id,"","Cancel the pending sign-in first.");return;}
      EditText field=new EditText(app);field.setHint(local?"https://pc.network.ts.net":"Paste your API key");field.setSingleLine();
      field.setInputType(local?17:129);field.setImportantForAutofill(8);
      if(local&&prefs.contains(p)){try{String value=key(p,null);if(Provider.tailnet(value))field.setText(value);}catch(Exception ignored){}}
      AlertDialog d=new AlertDialog.Builder(app).setTitle(local?"Ollama · private Tailscale Serve":p+" API key")
        .setMessage(local?"Enter your own PC HTTPS address only. Keep Funnel off. Restrict access to trusted devices and disable cloud on the PC. This server receives your prompts.":"Saved encrypted on this device. Requests to "+p+" may cost money.")
        .setView(field).setPositiveButton("Save",(dialog,which)->{
          String k=field.getText().toString().trim();field.setText("");
          final String value=local?k.toLowerCase(java.util.Locale.ROOT).replaceFirst("/$",""):k;
          if(local&&!Provider.tailnet(value)){reply(id,"","Use https://machine.network.ts.net without /api/tags");return;}
          if(k.isEmpty()){reply(id,"","Key was empty");return;}
          io.execute(()->{try{reply(id,key(p,value),"");}catch(Exception e){reply(id,"","Could not save key");}});
        }).setNegativeButton("Cancel",(d1,w)->reply(id,"","Cancelled"))
        .setNeutralButton("Remove",(d2,w)->{prefs.edit().remove(p).apply();reply(id,"","");})
        .setOnCancelListener(d3->reply(id,"","Cancelled")).create();
      d.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);d.show();return;
    }
    if(op.equals("models")){
      if(!prefs.contains(p)&&!"OpenRouter".equals(p)){reply(id,"",local?"Set your PC address first.":"Save a key first or enter a model ID manually.");return;}
      catalog.execute(()->{
        try{reply(id,Provider.models(p,"OpenRouter".equals(p)?"":link.route(p)),"");}
        catch(Exception e){reply(id,"",e instanceof Failure?e.getMessage():local?"Cannot reach PC. Check Tailscale and Ollama.":"Could not list models. Enter the ID manually.");}
      });
      return;
    }
    if(!op.equals("chat")||!prefs.contains(p)){reply(id,"",local?"Set your PC address in Settings.":"Add your "+p+" API key in Settings first.");return;}
    if(active!=null){reply(id,"","A reply is already in progress.");return;}
    Chat task=new Chat(id);
    active=task;
    network.execute(()->{
      try{task.check();task.finish(Provider.chat(p,link.route(p),q,task),"");}
      catch(SocketTimeoutException e){task.finish("","The model request timed out. Check the connection or choose a faster model.");}
      catch(Exception e){task.finish("",e instanceof Failure?e.getMessage():local?"PC unavailable. Check Tailscale, Serve and Ollama. No cloud fallback.":"Request failed. Check your connection, key and model.");}
    });
  }
  // Generate in private storage first so a failed renderer cannot truncate the chosen file.
  void publishDocument(JSONObject q,Uri uri)throws Exception{
    String project=q.getString("workspaceId");
    if(!project.matches("[a-zA-Z0-9-]{1,64}")||!currentProject.equals(project))throw new IOException();
    File dir=new File(app.getCacheDir(),"exports/"+project);
    if(!dir.mkdirs()&&!dir.isDirectory())throw new IOException();
    File staged=File.createTempFile("output-", ".tmp",dir);
    try{
      try(OutputStream out=new BufferedOutputStream(new FileOutputStream(staged))){Workshop.write(q,out);}
      if(!currentProject.equals(project))throw new IOException();
      try(InputStream in=new FileInputStream(staged);OutputStream out=app.getContentResolver().openOutputStream(uri,"wt")){
        byte[] bytes=new byte[32768];
        for(int n;(n=in.read(bytes))!=-1;)out.write(bytes,0,n);
      }
    }finally{staged.delete();dir.delete();}
  }
  void fileResult(int code,int result,Intent data){
    if(code==729){folders.picked(result,data);return;}
    String id=fileId;fileId=null;String payload=export;export=null;JSONObject content=binary;binary=null;
    if(id==null)return;
    if(result!=Activity.RESULT_OK||data==null||data.getData()==null){reply(id,"","Cancelled");return;}
    Uri uri=data.getData();
    if(!"content".equals(uri.getScheme())){reply(id,"","Unsupported file");return;}
    io.execute(()->{try{
      if(code==51){
        if(content!=null)publishDocument(content,uri);
        else try(OutputStream o=app.getContentResolver().openOutputStream(uri,"wt")){o.write(rawBytes(payload));}
        reply(id,"ok","");
      }
      else if(code==54){
        android.graphics.BitmapFactory.Options opts=new android.graphics.BitmapFactory.Options();
        opts.inJustDecodeBounds=true;
        try(InputStream stream=app.getContentResolver().openInputStream(uri)){
          android.graphics.BitmapFactory.decodeStream(stream,null,opts);
        }
        if(opts.outWidth<=0||opts.outHeight<=0)throw new Failure("Unsupported image");
        opts.inJustDecodeBounds=false;opts.inSampleSize=1;
        while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>1280)opts.inSampleSize*=2;
        try(InputStream stream=app.getContentResolver().openInputStream(uri)){
          android.graphics.Bitmap bitmap=android.graphics.BitmapFactory.decodeStream(stream,null,opts);
          if(bitmap==null)throw new Failure("Image unavailable");
          ByteArrayOutputStream bytes=new ByteArrayOutputStream();
          try{if(!bitmap.compress(android.graphics.Bitmap.CompressFormat.JPEG,83,bytes))throw new Failure("Image conversion failed");}
          finally{bitmap.recycle();}
          if(bytes.size()>890000)throw new Failure("Choose a smaller image");
          reply(id,"data:image/jpeg;base64,"+Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP),"");
        }
      }
      else reply(id,Provider.read(app.getContentResolver().openInputStream(uri),code==53?64000:16777216),"");
    }catch(Exception e){reply(id,"",e instanceof Failure?e.getMessage():"Could not open file");}});
  }
  void close(){if(login!=null)login.cancel();cancel();if(port!=null)port.close();port=null;io.shutdownNow();network.shutdownNow();catalog.shutdownNow();}
}
