package io.github.victorgeiger.guildswarmai;

import android.app.AlertDialog;
import android.net.Uri;
import android.widget.EditText;
import java.io.*;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

final class Sources {
  final Bridge host;
  final String slot,project,id,service,target;
  String session,token;
  Sources(Bridge h,JSONObject q)throws Exception{
    host=h;project=q.getString("workspaceId");id=q.getString("id");service=q.getString("service");
    if(!project.matches("[a-zA-Z0-9-]{1,64}")||!service.matches("GitHub|Calendar|Gmail|Drive|MCP"))throw new IOException();
    target=service.equals("MCP")?q.getString("endpoint"):"";
    if(service.equals("MCP")){
      URI uri=new URI(target);
      if(!target.matches("https://[a-zA-Z0-9.-]+/[a-zA-Z0-9_./-]*")||uri.getHost()==null||!uri.getHost().contains(".")||target.length()>300)throw new IOException();
    }
    slot="source/"+project+"/"+service+"/"+target;
  }
  void start(JSONObject q)throws Exception{
    String action=q.getString("action");
    if(action.equals("forget")){host.prefs.edit().remove(slot).apply();host.reply(id,"Removed","");return;}
    if(action.equals("connect")){
      EditText input=new EditText(host.app);input.setSingleLine();input.setImportantForAutofill(8);input.setInputType(129);
      new AlertDialog.Builder(host.app).setTitle(service+" · read-only access")
        .setMessage(target+"\nUse a short-lived read-only access token. Stored encrypted for this project. Remove here and revoke at the provider.")
        .setView(input).setPositiveButton("Save",(d,w)->{
          try{
            String value=input.getText().toString().trim();
            if(!value.matches("[!-~]{8,5000}"))throw new IOException();
            host.reply(id,host.key(slot,value),"");
          }catch(Exception e){host.reply(id,"","Could not save token.");}
        }).setNegativeButton("Cancel",(d,w)->host.reply(id,"","Cancelled"))
        .setOnCancelListener(d->host.reply(id,"","Cancelled")).show();return;
    }
    host.network.execute(()->{
      try{
        token=host.prefs.contains(slot)?host.key(slot,null):"";
        if(token.isEmpty()&&!service.matches("GitHub|MCP"))throw new IOException("Connect first");
        String result=service.equals("MCP")?mcp(q):read(q);
        host.reply(id,result.substring(0,Math.min(result.length(),12000)),"");
      }catch(Exception e){host.reply(id,"","Read failed. Check access, selection and token expiry. MCP requires JSON responses and read-only tool annotations.");}
    });
  }
  String request(String address,JSONObject body)throws Exception{
    if(!host.currentProject.equals(project)||(!token.isEmpty()&&!host.prefs.contains(slot)))throw new IOException();
    HttpsURLConnection c=(HttpsURLConnection)new URL(address).openConnection();
    try{
      c.setInstanceFollowRedirects(false);c.setUseCaches(false);c.setConnectTimeout(6000);c.setReadTimeout(12000);
      if(!token.isEmpty())c.setRequestProperty("Authorization","Bearer "+token);
      if(body!=null){
        c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
        c.setRequestProperty("Accept","application/json, text/event-stream");
        c.setRequestProperty("MCP-Protocol-Version","2025-06-18");
        if(session!=null)c.setRequestProperty("Mcp-Session-Id",session);
        try(OutputStream out=c.getOutputStream()){out.write(Bridge.rawBytes(body.toString()));}
      }
      int code=c.getResponseCode();
      if(code<200||code>=300)throw new IOException();
      if(body!=null&&session==null)session=c.getHeaderField("Mcp-Session-Id");
      return code==202?"":Provider.read(c.getInputStream(),1048576);
    }finally{c.disconnect();}
  }
  JSONObject rpc(int num,String method,JSONObject params)throws Exception{
    JSONObject message=new JSONObject().put("jsonrpc","2.0").put("method",method).put("params",params);
    if(num>0)message.put("id",num);
    String raw=request(target,message);
    if(num==0)return null;
    JSONObject reply=new JSONObject(raw);
    if(reply.getInt("id")!=num)throw new IOException();
    return reply.getJSONObject("result");
  }
  String mcp(JSONObject q)throws Exception{
    for(InetAddress ip:InetAddress.getAllByName(new URI(target).getHost()))
      if(ip.isLoopbackAddress()||ip.isAnyLocalAddress()||ip.isSiteLocalAddress()||ip.isLinkLocalAddress()||ip.isMulticastAddress()||(ip.getAddress().length==16&&(ip.getAddress()[0]&254)==252))throw new IOException();
    JSONObject init=rpc(1,"initialize",new JSONObject().put("protocolVersion","2025-06-18").put("capabilities",new JSONObject())
      .put("clientInfo",new JSONObject().put("name","GuildSwarmAI").put("version","0.11.0")));
    if(!"2025-06-18".equals(init.getString("protocolVersion")))throw new IOException();
    rpc(0,"notifications/initialized",new JSONObject());
    JSONArray tools=rpc(2,"tools/list",new JSONObject()).getJSONArray("tools"),allowed=new JSONArray();
    for(int i=0;i<tools.length();i++){
      JSONObject t=tools.getJSONObject(i),a=t.optJSONObject("annotations");
      if(a==null||!a.optBoolean("readOnlyHint",false))continue;
      allowed.put(t);
      if("call".equals(q.getString("action"))&&t.getString("name").equals(q.getString("tool")))
        return rpc(3,"tools/call",new JSONObject().put("name",t.getString("name")).put("arguments",q.getJSONObject("arguments"))).toString(2);
    }
    return allowed.toString(2);
  }
  String read(JSONObject q)throws Exception{
    String ref=q.getString("ref"),path=q.getString("tool");
    if(service.equals("GitHub")){
      if(!ref.matches("[a-zA-Z0-9_-]+/[a-zA-Z0-9_.-]+")||ref.endsWith("/..")||ref.endsWith("/.")||!path.matches("issues|pulls|actions/runs"))throw new IOException();
      String raw=request("https://api.github.com/repos/"+ref+"/"+path+"?per_page=8",null);
      JSONArray rows=path.equals("actions/runs")?new JSONObject(raw).getJSONArray("workflow_runs"):new JSONArray(raw);
      StringBuilder out=new StringBuilder();
      for(int i=0;i<rows.length();i++){
        JSONObject r=rows.getJSONObject(i);
        out.append(r.optString("title",r.optString("display_title"))).append(" · ").append(r.optString("state",r.optString("conclusion"))).append("\n").append(r.getString("html_url")).append("\n\n");
      }
      return out.toString();
    }
    if(service.equals("Gmail")&&path.equals("Search")){
      if(ref.trim().isEmpty()||ref.length()>300)throw new IOException();
      return new JSONObject(request("https://gmail.googleapis.com/gmail/v1/users/me/threads?maxResults=10&fields=threads(id,snippet)&q="+Uri.encode(ref),null)).toString(2);
    }
    if(service.equals("Calendar")){
      if(path.equals("List calendars"))return new JSONObject(request("https://www.googleapis.com/calendar/v3/users/me/calendarList?fields=items(id,summary,timeZone)",null)).toString(2);
      String cal=q.getString("calendar"),end=q.getString("until");
      if(cal.isEmpty()||cal.length()>256||cal.equals(".")||cal.equals("..")||!end.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")||ref.compareTo(end)>0)throw new IOException();
      if(!ref.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))throw new IOException();
      return new JSONObject(request("https://www.googleapis.com/calendar/v3/calendars/"+Uri.encode(cal)+"/events?singleEvents=true&maxResults=25&timeMin="+ref+"T00:00:00Z&timeMax="+end+"T23:59:59.999Z&fields=items(summary,start,end,htmlLink)",null)).toString(2);
    }
    if(!ref.matches("[a-zA-Z0-9_-]{1,200}"))throw new IOException();
    if(service.equals("Gmail"))return "https://mail.google.com/mail/u/0/#all/"+ref+"\n"+request("https://gmail.googleapis.com/gmail/v1/users/me/threads/"+ref+"?format=full&fields=messages(snippet,internalDate)",null);
    String base="https://www.googleapis.com/drive/v3/files/"+ref;
    JSONObject file=new JSONObject(request(base+"?fields=name,mimeType,webViewLink",null));
    String mime=file.getString("mimeType");
    if(!mime.equals("application/vnd.google-apps.document")&&!mime.equals("text/plain"))throw new IOException();
    return file.getString("name")+"\n"+file.optString("webViewLink")+"\n"+request(base+(mime.equals("text/plain")?"?alt=media":"/export?mimeType=text%2Fplain"),null);
  }
}