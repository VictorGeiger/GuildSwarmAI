package io.github.victorgeiger.guildswarmai;

import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.TreeSet;
import org.json.*;

/** Native-only HTTPS client. Neither the URLs nor the credentials come from model output. */
final class Provider {
  static final class Failure extends Exception { Failure(String s){super(s);} }
  interface Stream {
    void check() throws Failure;
    void connect(HttpsURLConnection c) throws Failure;
    void delta(String text) throws Failure;
  }
  static String endpoint(String name, boolean catalog) {
    switch(name){
      case "Grok": return "https://api.x.ai/v1/"+(catalog?"models":"chat/completions");
      case "Ollama Cloud": return "https://ollama.com/v1/"+(catalog?"models":"chat/completions");
      case "DeepSeek": return "https://api.deepseek.com/"+(catalog?"models":"chat/completions");
      case "OpenAI": return "https://api.openai.com/v1/"+(catalog?"models":"chat/completions");
      case "OpenRouter": return "https://openrouter.ai/api/v1/"+(catalog?"models":"chat/completions");
      case "Gemini": return "https://generativelanguage.googleapis.com/v1beta/"+(catalog?"models?pageSize=1000":"openai/chat/completions");
      case "Anthropic": return "https://api.anthropic.com/v1/"+(catalog?"models?limit=1000":"messages");
      default: return null;
    }
  }

  static boolean tailnet(String address){
    return address.matches("https://[a-z0-9][a-z0-9-]{0,62}[.][a-z0-9][a-z0-9-]{0,62}[.]ts[.]net");
  }
  static JSONObject localCatalog(JSONObject data)throws Exception{
    JSONArray rows=data.getJSONArray("models"),ids=new JSONArray();
    JSONObject features=new JSONObject();
    for(int i=0;i<rows.length();i++){
      JSONObject m=rows.getJSONObject(i);
      String name=m.optString("name","");
      JSONArray caps=m.optJSONArray("capabilities");
      if(!name.matches("[a-zA-Z0-9_./:-]{1,180}")||name.toLowerCase(Locale.ROOT).contains("cloud")
        ||m.has("remote_host")||m.has("remote_model")||m.has("remote")||m.optLong("size",0)<=0
        ||(caps!=null&&!has(caps,"completion")))continue;
      ids.put(name);
      if(caps!=null)features.put(name,caps);
    }
    if(ids.length()==0)throw new Failure("No local chat models installed on the PC.");
    return new JSONObject().put("ids",ids).put("features",features);
  }

  static HttpsURLConnection open(String name,String key,boolean catalog) throws IOException {
    return open(name,key,catalog,null);
  }
  static HttpsURLConnection open(String name,String key,boolean catalog,String model)throws IOException{
    boolean local="Ollama".equals(name);
    if(local&&key.startsWith("{")){
      try{return new GuildLink(key).connect(new JSONObject(key).getString("host"),catalog?"/api/tags":"/v1/chat/completions");}
      catch(Exception e){throw new IOException("Invalid paired route",e);}
    }
    if(local&&!tailnet(key))throw new IOException("Invalid PC address");
    String target=local?key+(catalog?"/api/tags":"/v1/chat/completions"):endpoint(name,catalog);
    if("Anthropic".equals(name)&&model!=null){
      if(!model.matches("[a-zA-Z0-9_-]+"))throw new IOException("Invalid model ID");
      target="https://api.anthropic.com/v1/models/"+model;
    }
    HttpsURLConnection c=(HttpsURLConnection)new URL(target).openConnection();
    c.setInstanceFollowRedirects(false);
    c.setUseCaches(false);
    c.setConnectTimeout(15000);
    c.setReadTimeout(catalog?20000:120000);
    if(name.equals("Anthropic")){
      c.setRequestProperty("x-api-key",key);
      c.setRequestProperty("anthropic-version","2023-06-01");
    } else if(catalog && name.equals("Gemini")){
      c.setRequestProperty("x-goog-api-key",key);
    } else if (!local&&!key.isEmpty()) c.setRequestProperty("Authorization","Bearer "+key);
    return c;
  }

  static String read(InputStream input,int max)throws Exception{
    try(InputStream in=input;ByteArrayOutputStream out=new ByteArrayOutputStream()){
      byte[] buf=new byte[8192];int n;
      while((n=in.read(buf))!=-1){if(out.size()+n>max)throw new Failure("File or response too large");out.write(buf,0,n);}
      return out.toString("UTF-8");
    }
  }
  static Failure http(String name,int code) {
    String hint=code==401||code==403?"Check your key and access.":code==429?"Check quota or retry later.":code==402?"Check your credit balance.":"Check model ID and context length.";
    return new Failure(name+" HTTP "+code+" — "+hint);
  }

  static boolean has(JSONArray a,String target){
    if(a!=null)for(int i=0;i<a.length();i++)if(target.equals(a.optString(i)))return true;
    return false;
  }
  static String modelIds(String provider,JSONObject r)throws Exception{
    boolean google=provider.equals("Gemini");
    JSONArray data=r.getJSONArray(google?"models":"data");
    TreeSet<String> ids=new TreeSet<>();
    for(int i=0;i<data.length();i++){
      JSONObject row=data.optJSONObject(i);
      if(row==null)continue;
      String id=row.optString(google?"name":"id","");
      if(google){
        if(!has(row.optJSONArray("supportedGenerationMethods"),"generateContent"))continue;
        if(id.startsWith("models/"))id=id.substring(7);
      }
      if(id.isEmpty()||id.length()>240||id.matches(".*\\s.*"))continue;
      JSONObject architecture=row.optJSONObject("architecture");
      if(architecture!=null){
        if(architecture.has("input_modalities")&&!has(architecture.optJSONArray("input_modalities"),"text"))continue;
        if(architecture.has("output_modalities")&&!has(architecture.optJSONArray("output_modalities"),"text"))continue;
      }
      String lower=id.toLowerCase(Locale.ROOT);
      if(provider.equals("Grok")&&lower.matches(".*(imagine|video|voice).*"))continue;
      if(lower.matches(".*(embedding|tts|realtime|transcribe|whisper|moderation|dall-e|audio|image|imagen|veo-|sora-|native-audio|robotics|computer-use|deep-research|codex).*"))continue;
      if(provider.equals("OpenAI")&&!lower.matches("(ft:)?(gpt-|chatgpt-|o[134]).*"))continue;
      ids.add(id);
    }
    if(ids.isEmpty())throw new Failure("No text chat models listed. Enter a model ID manually.");
    return new JSONArray(ids).toString();
  }
  static String models(String provider,String key)throws Exception {
    HttpsURLConnection c=open(provider,key,true);
    try{
      int code=c.getResponseCode();
      if(code!=200)throw http(provider, code);
      JSONObject catalog=new JSONObject(read(c.getInputStream(),8*1024*1024));
      if(provider.equals("Ollama"))return localCatalog(catalog).toString();
      String ids=modelIds(provider,catalog);
      if(!provider.equals("OpenRouter"))return ids;
      JSONArray rows=catalog.getJSONArray("data");
      JSONObject rates=new JSONObject(),features=new JSONObject();
      for(int i=0;i<rows.length();i++){
        JSONObject row=rows.optJSONObject(i);
        if(row==null)continue;
        JSONArray flags=new JSONArray();
        JSONObject arch=row.optJSONObject("architecture");
        if(arch!=null&&has(arch.optJSONArray("input_modalities"),"image"))flags.put("vision");
        if(has(row.optJSONArray("supported_parameters"),"tools"))flags.put("tools");
        features.put(row.optString("id"),flags);
        JSONObject price=row.optJSONObject("pricing");
        if(price==null)continue;
        double in=price.optDouble("prompt",-1)*1e6,out=price.optDouble("completion",-1)*1e6;
        if(in>=0&&out>=0&&in<1e9&&out<1e9)
          rates.put(row.optString("id"),new JSONArray().put(in).put(out));
      }
      return new JSONObject().put("ids",new JSONArray(ids)).put("rates",rates).put("features",features).toString();
    }finally{c.disconnect();}
  }

  static JSONObject body(String p,JSONObject q)throws Exception{
    String model=q.getString("model"),effort=q.optString("effort","");
    JSONArray turns=q.getJSONArray("messages"),messages=new JSONArray();
    JSONObject body=new JSONObject().put("model",model);
    int cap=q.optInt("maxTokens",0);
    if(cap!=0 && cap<1)throw new Failure("Invalid output limit.");
    if(cap!=0)body.put(p.equals("OpenAI")?"max_completion_tokens":"max_tokens",cap);
    if(p.equals("Anthropic"))body.put("system",q.getString("system"));
    else messages.put(new JSONObject().put("role","system").put("content",q.getString("system")));
    for(int i=0;i<turns.length();i++)messages.put(turns.getJSONObject(i));
    if(p.equals("OpenAI")&&model.matches("o3|o4-mini|gpt-5|gpt-5-mini")&&effort.matches("low|medium|high"))
      body.put("reasoning_effort",effort);
    // GuildSwarm uses its existing permission-controlled textual tool protocol.
    // Only answer text is surfaced; reasoning text is not re-sent or persisted.
    if(p.equals("DeepSeek")){
      boolean thinking=cap!=32 && (effort.matches("low|medium|high")||model.equals("deepseek-reasoner"));
      body.put("thinking",new JSONObject().put("type",thinking?"enabled":"disabled"));
      if(thinking&&effort.matches("low|medium|high"))body.put("reasoning_effort",effort.equals("medium")?"high":effort);
    }
    return body.put("messages",messages);
  }

  // A rejected streaming parameter is safe to retry once. Never replay a partial,
  // cancelled, timed-out, or otherwise possibly billable request.
  static boolean rejectsStream(int status,InputStream error) {
    if((status!=400&&status!=422)||error==null)return false;
    try{
      JSONObject e=new JSONObject(read(error,65536)).getJSONObject("error");
      String m=e.optString("message","").toLowerCase(Locale.ROOT);
      return "stream".equals(e.optString("param")) ||
        m.contains("stream")&&(m.contains("not support")||m.contains("unsupported")||m.contains("doesn't support")||m.contains("must be verified")||m.contains("not available"));
    }catch(Exception ignored){return false;}
  }
  static String chat(String p,String key,JSONObject q,Stream sink)throws Exception{
    if(p.equals("Ollama")){
      sink.check();
      JSONArray ids=new JSONObject(models(p,key)).getJSONArray("ids");
      if(!has(ids,q.getString("model")))throw new Failure("Choose an installed local model. No cloud fallback.");
      sink.check();
    }
    JSONObject body=body(p,q);
    if(p.equals("Anthropic")&&!body.has("max_tokens")){
      sink.check();
      HttpsURLConnection info=open(p,key,true,q.getString("model"));
      try{
        sink.connect(info);
        int code=info.getResponseCode();
        if(code!=200)throw http(p,code);
        int limit=new JSONObject(read(info.getInputStream(),1048576)).optInt("max_tokens",0);
        if(limit<=0)throw new Failure("Claude model output limit unavailable. Refresh models and retry.");
        body.put("max_tokens",limit);
      }finally{info.disconnect();}
    }
    boolean probe=q.optInt("maxTokens",0)==32||q.optBoolean("agentTurn");
    if(!probe)body.put("stream",true);
    for(int i=0;i<2;i++){
      sink.check();
      HttpsURLConnection c=open(p,key,false);
      try{
        if(p.equals("Ollama")&&q.has("localTimeout"))
          c.setReadTimeout(Math.max(30,Math.min(1800,q.optInt("localTimeout",300)))*1000);
        sink.connect(c);
        c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
        byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);
        c.setFixedLengthStreamingMode(bytes.length);
        sink.check();
        try(OutputStream out=c.getOutputStream()){sink.check();out.write(bytes);}
        int code=c.getResponseCode();
        sink.check();
        if(code!=200){
          if(!probe&&!p.equals("Ollama")&&i==0&&rejectsStream(code,c.getErrorStream())){body.remove("stream");continue;}
          throw http(p,code);
        }
        String contentType=c.getContentType();
        String text;
        if(contentType!=null && contentType.toLowerCase(Locale.ROOT).contains("text/event-stream"))
          text=stream(c.getInputStream(),sink);
        else {
          JSONObject result=new JSONObject(read(c.getInputStream(),2097152));
          text=complete(p,result);
          if(q.optBoolean("agentTurn")&&!text.trim().isEmpty()){
            sink.check();
            return new JSONObject().put("reply13",text).put("usage",result.optJSONObject("usage")).toString();
          }
        }
        sink.check();
        if(text.trim().isEmpty())throw new Failure("The model returned an empty response.");
        return text;
      }finally{c.disconnect();}
    }
    throw new Failure("No response.");
  }
  static String complete(String p,JSONObject r)throws Exception {
    if(!"Anthropic".equals(p)){
      JSONObject m=r.getJSONArray("choices").getJSONObject(0).getJSONObject("message");
      return m.isNull("content")?"":m.getString("content");
    }
    StringBuilder text=new StringBuilder();
    JSONArray a=r.getJSONArray("content");
    for(int i=0;i<a.length();i++)text.append(a.getJSONObject(i).optString("text",""));
    return text.toString();
  }

  static String stream(InputStream input,Stream sink)throws Exception {
    StringBuilder text=new StringBuilder();
    // Enforce a wire limit even for a malformed single line without a newline.
    InputStream bounded=new FilterInputStream(input){
      int left=16*1024*1024;
      @Override public int read(byte[] b,int off,int len)throws IOException{
        if(left<=0)throw new IOException("Stream too large");
        int n=super.read(b,off,Math.min(len,left));
        if(n>0)left-=n;
        return n;
      }
    };
    try(BufferedReader reader=new BufferedReader(new InputStreamReader(bounded, StandardCharsets.UTF_8))){
      String line;
      while((line=reader.readLine())!=null){
        sink.check();
        if(!line.startsWith("data:"))continue;
        String data=line.substring(5).trim();
        if(data.isEmpty())continue;
        if(data.equals("[DONE]"))return text.toString();
        JSONObject r=new JSONObject(data);
        String type=r.optString("type","");
        if("error".equals(type)||!r.isNull("error"))throw new Failure("Provider interrupted this reply.");
        if("message_stop".equals(type))return text.toString();
        String piece="";
        if("content_block_delta".equals(type)){
          JSONObject d=r.getJSONObject("delta");
          if("text_delta".equals(d.optString("type")))piece=d.optString("text","");
        }else if(r.has("choices")){
          JSONObject choice=r.getJSONArray("choices").optJSONObject(0);
          if(choice==null)continue;
          if("error".equals(choice.optString("finish_reason")))throw new Failure("Provider interrupted this reply.");
          JSONObject d=choice.optJSONObject("delta");
          if(d!=null && !d.isNull("content"))piece=d.getString("content");
        }
        if(!piece.isEmpty()){
          if(text.length()+piece.length()>2097152)throw new Failure("Response too large");
          text.append(piece);
          sink.delta(piece);
        }
      }
    }
    throw new Failure("Reply interrupted. Partial text may be incomplete.");
  }
}
