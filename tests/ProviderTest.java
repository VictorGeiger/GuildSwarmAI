package io.github.victorgeiger.guildswarmai;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.net.*;
import java.security.cert.Certificate;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

/** JVM tests with synthetic responses only. Run via test-provider.sh. */
public class ProviderTest {
  static int checks;
  static void expect(boolean ok){checks++;if(!ok)throw new AssertionError("Check "+checks);}
  static InputStream in(String s){return new ByteArrayInputStream(s.getBytes(StandardCharsets.UTF_8));}
  static class Listener implements Provider.Stream {
    String value="";
    boolean stop;
    public void check()throws Provider.Failure{if(stop)throw new Provider.Failure("Stopped");}
    public void connect(HttpsURLConnection c)throws Provider.Failure{check();}
    public void delta(String t)throws Provider.Failure{check();value+=t;}
  }
  static final ArrayDeque<Fixture> queue=new ArrayDeque<>();
  static class Fixture extends HttpsURLConnection {
    ByteArrayOutputStream sent=new ByteArrayOutputStream();
    String mime,body;
    int status;
    boolean closed;
    Fixture(int code,String contentType,String text)throws Exception{
      super(new URL("https://example.invalid"));status=code;mime=contentType;body=text;queue.add(this);
    }
    public Certificate[] getServerCertificates(){return null;}
    public Certificate[] getLocalCertificates(){return null;}
    public String getCipherSuite(){return "";}
    public void disconnect(){closed=true;}
    public void connect(){}
    public boolean usingProxy(){return false;}
    public OutputStream getOutputStream(){return sent;}
    public InputStream getInputStream(){return in(body);}
    public InputStream getErrorStream(){return in(body);}
    public int getResponseCode(){return status;}
    public String getContentType(){return mime;}
  }
  public static void main(String[] args)throws Exception{
    URL.setURLStreamHandlerFactory(protocol->new URLStreamHandler(){
      protected URLConnection openConnection(URL u){return queue.remove();}
    });
    final String sse="text/event-stream; charset=utf-8",json="application/json";
    String chunk="data: {\"choices\":[{\"delta\":{\"content\":\"Hi 😀\"}}]}\n\n";
    String full="{\"choices\":[{\"message\":{\"content\":\"Complete\"}}]}";
    String request="{\"model\":\"gpt-5-mini\",\"system\":\"brief\",\"messages\":[{\"role\":\"user\",\"content\":\"hello\"}],\"effort\":\"low\"}";
    JSONObject q=new JSONObject(request);
    for(String provider:new String[]{"OpenAI","Gemini","Anthropic","OpenRouter"}){
      for(int limit:new int[]{32,512,2048,8192,32000}){
        JSONObject capped=Provider.body(provider,new JSONObject(request).put("maxTokens",limit));
        expect(capped.getInt(provider.equals("OpenAI")?"max_completion_tokens":"max_tokens")==limit);
      }
    }
    try{Provider.body("Gemini",new JSONObject(request).put("maxTokens",-1));throw new AssertionError();}
    catch(Provider.Failure expected){checks++;}
    Fixture first=new Fixture(200,sse,": keep-alive\r\n\r\n"+chunk+"data: {\"choices\":[]}\n\ndata: [DONE]\n\n");
    Listener l=new Listener();
    expect("Hi 😀".equals(Provider.chat("OpenAI","test",q,l)));
    expect(l.value.equals("Hi 😀")&&first.closed);
    expect(new JSONObject(first.sent.toString("UTF-8")).getString("reasoning_effort").equals("low"));
    expect(!Provider.body("Gemini",q).has("reasoning_effort"));
    expect(!Provider.body("OpenAI",new JSONObject(request).put("model","gpt-4o")).has("reasoning_effort"));
    expect(!Provider.body("OpenAI",new JSONObject(request).put("effort","arbitrary")).has("reasoning_effort"));
    expect(Provider.body("Anthropic",q).getString("system").equals("brief"));
    expect(Provider.body("Anthropic",q).getJSONArray("messages").length()==1);
    JSONObject deep=new JSONObject(request).put("model","deepseek-flash");
    expect(Provider.endpoint("DeepSeek",true).equals("https://api.deepseek.com/models"));
    expect(Provider.endpoint("DeepSeek",false).endsWith("/chat/completions"));
    expect(Provider.body("DeepSeek",deep).getJSONObject("thinking").getString("type").equals("enabled"));
    expect(Provider.body("DeepSeek",new JSONObject(deep.toString()).put("effort","")).getJSONObject("thinking").getString("type").equals("disabled"));
    expect(Provider.body("DeepSeek",new JSONObject(deep.toString()).put("maxTokens",32)).getJSONObject("thinking").getString("type").equals("disabled"));
    Fixture deepModels=new Fixture(200,json,"{\"data\":[{\"id\":\"deepseek-flash\"},{\"id\":\"deepseek-v4-pro\"}]}");
    expect(Provider.models("DeepSeek","test").contains("deepseek-flash"));
    expect("Bearer test".equals(deepModels.getRequestProperty("Authorization")));
    new Fixture(200,sse,"data: {\"choices\":[{\"delta\":{\"reasoning_content\":\"private\",\"content\":\"Reply\"}}]}\n\ndata: [DONE]\n");
    expect("Reply".equals(Provider.chat("DeepSeek","test",deep,new Listener())));
    String claude="event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"Test\"}}\n\ndata: {\"type\":\"message_stop\"}\n";
    new Fixture(200,json,"{\"max_tokens\":64000}");
    Fixture response=new Fixture(200,sse,claude);
    expect("Test".equals(Provider.chat("Anthropic","test",q,new Listener())));
    expect(new JSONObject(response.sent.toString("UTF-8")).getInt("max_tokens")==64000);
    new Fixture(200,json,"{\"max_tokens\":64000}");
    new Fixture(200,json,"{\"content\":[{\"text\":\"One\"},{\"text\":\"Two\"}]}");
    expect("OneTwo".equals(Provider.chat("Anthropic","test",q,new Listener())));
    new Fixture(400,json,"{\"error\":{\"param\":\"stream\"}}");
    Fixture fallback=new Fixture(200,json,full);
    expect("Complete".equals(Provider.chat("OpenAI","test",q,new Listener())));
    expect(!new JSONObject(fallback.sent.toString("UTF-8")).has("stream"));
    new Fixture(429,json,"{\"error\":{\"param\":\"stream\"}}");
    try{Provider.chat("OpenAI","test",q,new Listener());throw new AssertionError();}
    catch(Provider.Failure f){expect(f.getMessage().contains("429"));}
    new Fixture(200,sse,chunk);
    try{Provider.chat("Gemini","test",q,new Listener());throw new AssertionError();}
    catch(Provider.Failure f){expect(f.getMessage().contains("interrupted"));}
    new Fixture(200,sse,chunk+"data: {\"error\":{\"message\":\"sensitive\"}}\n");
    try{Provider.chat("OpenRouter","test",q,new Listener());throw new AssertionError();}
    catch(Provider.Failure f){expect(!f.getMessage().contains("sensitive"));}
    Fixture stopped=new Fixture(200,sse,chunk+chunk+"data: [DONE]\n");
    Listener cancel=new Listener(){
      public void delta(String t)throws Provider.Failure{super.delta(t);stop=true;}
    };
    try{Provider.chat("OpenAI","test",q,cancel);throw new AssertionError();}
    catch(Provider.Failure f){expect(cancel.value.equals("Hi 😀")&&stopped.closed&&f.getMessage().equals("Stopped"));}
    Fixture google=new Fixture(200,json,"{\"models\":[{\"name\":\"models/gemini-flash\",\"supportedGenerationMethods\":[\"generateContent\"]},{\"name\":\"models/other\"}]}");
    expect(Provider.models("Gemini","demo").equals("[\"gemini-flash\"]"));
    expect("demo".equals(google.getRequestProperty("x-goog-api-key"))&&!google.getInstanceFollowRedirects());
    new Fixture(200,json,"{\"data\":[{\"id\":\"gpt-5\"},{\"id\":\"gpt-5\"},{\"id\":\"gpt-image-1\"}]}");
    expect(Provider.models("OpenAI","test").equals("[\"gpt-5\"]"));
    new Fixture(200,json,"{\"data\":[{\"id\":\"claude-sonnet\"}]}");
    expect(Provider.models("Anthropic","test").equals("[\"claude-sonnet\"]"));
    new Fixture(200,json,"{\"data\":[{\"id\":\"model-a\",\"pricing\":{\"prompt\":\"0.000001\",\"completion\":\"0.000002\"},\"architecture\":{\"output_modalities\":[\"text\"]}},{\"id\":\"model-b\",\"architecture\":{\"output_modalities\":[\"video\"]}}]}");
    JSONObject catalog=new JSONObject(Provider.models("OpenRouter",""));
    expect(catalog.getJSONArray("ids").toString().equals("[\"model-a\"]"));
    expect(catalog.getJSONObject("rates").getJSONArray("model-a").getDouble(1)==2);
    Fixture probe=new Fixture(200,json,"{\"choices\":[{\"message\":{\"content\":\"OK\"}}]}");
    expect("OK".equals(Provider.chat("OpenAI","test",new JSONObject(request).put("maxTokens",32),new Listener())));
    expect(!new JSONObject(probe.sent.toString("UTF-8")).has("stream"));
    expect(GuildLink.address("192.168.2.44",false));
    expect(GuildLink.address("100.64.1.5",true));
    for(String address:new String[]{"127.0.0.1","192.168.0.999","10.1.2.3:443","10.02.1.1","8.8.8.8","100.127.0.7","169.254.169.254"})
      expect(!GuildLink.address(address,false));
    GuildLink pair=GuildLink.create(new String[]{"192.168.1.101","-","0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"});
    expect(new GuildLink(pair.key("")).code().equals(pair.code()));
    try{pair.connect("192.168.1.102","/health");throw new AssertionError();}catch(IllegalArgumentException expected){checks++;}
    String pc="https://host.network.ts.net";
    expect(Provider.tailnet(pc));
    for(String bad:new String[]{"http://host.network.ts.net",pc+"/foo",pc+".org",pc+"@x.org","https://192.168.1.1"})
      expect(!Provider.tailnet(bad));
    String list="{\"models\":[{\"name\":\"local:4b\",\"size\":700,\"capabilities\":[\"completion\",\"vision\"]},{\"name\":\"x:cloud\",\"size\":100},{\"name\":\"y\",\"size\":400,\"remote_host\":\"a\"}]}";
    new Fixture(200,json,list);
    JSONObject local=new JSONObject(Provider.models("Ollama",pc));
    expect(local.getJSONArray("ids").length()==1&&local.getJSONArray("ids").getString(0).equals("local:4b"));
    new Fixture(200,json,list);
    try{Provider.chat("Ollama",pc,q,new Listener());throw new AssertionError();}
    catch(Provider.Failure expected){expect(expected.getMessage().contains("local model"));}
    new Fixture(200,json,list);
    Fixture streamLocal=new Fixture(200,sse,chunk+"data: [DONE]\n\n");
    expect(Provider.chat("Ollama",pc,new JSONObject(request).put("model","local:4b"),new Listener()).equals("Hi 😀"));
    expect(streamLocal.getRequestProperty("Authorization")==null);
    expect(Provider.endpoint("Groq",false)==null);
    for(String p:new String[]{"Grok","Ollama Cloud"}){
      String host=p.equals("Grok")?"https://api.x.ai":"https://ollama.com";
      expect(Provider.endpoint(p,false).equals(host+"/v1/chat/completions"));
      expect(Provider.endpoint(p,true).equals(host+"/v1/models"));
      new Fixture(200,json,"{\"data\":[{\"id\":\"sample\"}]}");
      expect(Provider.models(p,"key").contains("sample"));
      Fixture live=new Fixture(200,sse,chunk+"data: [DONE]\n\n");
      expect(Provider.chat(p,"key",new JSONObject(request).put("maxTokens",256),new Listener()).equals("Hi 😀"));
      expect("Bearer key".equals(live.getRequestProperty("Authorization")));
    }
    expect(queue.isEmpty());
    System.out.println("PASS "+checks+" provider checks");
  }
}
