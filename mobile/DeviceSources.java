package io.github.victorgeiger.guildswarmai;

import android.app.*;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract.Instances;
import android.os.*;
import org.json.JSONObject;
import java.util.*;
import java.text.DateFormat;

final class DeviceSources {
  final Bridge bridge;
  final Main app;
  Intent incoming;
  JSONObject pending;
  String permissionId;
  static final String[] LINKS={
   "https://docs.google.com/forms/d/e/1FAIpQLSeCtesQEr5V_4v5srHgDiAJKxalzmPhHZnWd6fVo9QtAD8afg/viewform",
   "https://discord.gg/fZVm3tQMrg","https://linktr.ee/VictorVGeiGer","https://www.patreon.com/c/VictorVGeiGer"
  };
  DeviceSources(Bridge bridge){this.bridge=bridge;app=bridge.app;}
  void accept(Intent i){
    if(i==null||!Intent.ACTION_SEND.equals(i.getAction()))return;
    incoming=i;
    app.setIntent(new Intent());
    app.signalShare();
  }
  boolean handle(JSONObject q,String op,String id){
    try{
      switch(op){
       case "clearSources":
        String project=q.getString("workspaceId");
        if(!project.matches("[a-zA-Z0-9-]{1,64}"))throw new IllegalArgumentException();
        SharedPreferences.Editor edit=bridge.prefs.edit();
        for(String k:bridge.prefs.getAll().keySet())if(k.startsWith("source/"+project+"/"))edit.remove(k);
        edit.apply();break;
       case "community":
        app.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(LINKS[q.getInt("index")])));
        break;
       case "sharePending": bridge.reply(id,incoming==null?"":"ready","");return true;
       case "discardShare": incoming=null;break;
       case "shared":
        Intent src=incoming;
        if(src==null||bridge.fileId!=null)throw new IllegalStateException();
        CharSequence text=src.getCharSequenceExtra(Intent.EXTRA_TEXT);
        Uri uri=src.getParcelableExtra(Intent.EXTRA_STREAM);
        if(uri==null&&text!=null){
          incoming=null;bridge.reply(id,text.toString().substring(0,Math.min(64000,text.length())),"");return true;
        }
        if(uri==null||!"content".equals(uri.getScheme())||
          (src.getFlags()&Intent.FLAG_GRANT_READ_URI_PERMISSION)==0||
          app.checkUriPermission(uri,android.os.Process.myPid(),android.os.Process.myUid(),Intent.FLAG_GRANT_READ_URI_PERMISSION)!=0)
          throw new SecurityException();
        String type=app.getContentResolver().getType(uri);
        if(type==null||!(type.startsWith("image/")||type.startsWith("text/")||type.equals("application/json")))throw new IllegalArgumentException();
        incoming=null;bridge.fileId=id;
        bridge.fileResult(type.startsWith("image/")?54:53,Activity.RESULT_OK,new Intent().setData(uri));return true;
       case "careAlarm":
        CareAlarm.schedule(app,q.optLong("delay",0));break;
       case "carePermission":
        if(Build.VERSION.SDK_INT>=33&&app.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0){
          permissionId=id;app.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},703);return true;
        }
        break;
       case "calendarList": case "calendar":
        if(app.checkSelfPermission("android.permission.READ_CALENDAR")!=0){
          if(pending!=null)throw new IllegalStateException();
          pending=q;app.requestPermissions(new String[]{"android.permission.READ_CALENDAR"},702);
        }else calendar(q);
        return true;
       default:return false;
      }
      bridge.reply(id,"ok","");
    }catch(Exception e){bridge.reply(id,"","Unavailable. Choose a text file, photo or supported app.");}
    return true;
  }
  void permission(int request,boolean granted){
    if(request==703&&permissionId!=null){
      bridge.reply(permissionId,"",granted?"":"Reminders blocked. Offline care still works.");permissionId=null;
    }
    if(request==702&&pending!=null){
      JSONObject q=pending;pending=null;
      if(granted)calendar(q);else bridge.reply(q.optString("id"),"","Calendar access declined.");
    }
  }
  void calendar(JSONObject q){
    bridge.io.execute(()->{
      String id=q.optString("id");
      try{
        if(q.optString("op").equals("calendarList")){
          org.json.JSONArray list=new org.json.JSONArray();
          try(Cursor c=app.getContentResolver().query(android.provider.CalendarContract.Calendars.CONTENT_URI,new String[]{"_id","calendar_displayName","account_name"},null,null,null)){
            while(c!=null&&c.moveToNext())list.put(new JSONObject().put("key",c.getString(0)).put("label",c.getString(1)+" · "+c.getString(2)));
          }
          bridge.reply(id,list.toString(),"");return;
        }
        Calendar day=Calendar.getInstance();
        day.set(Calendar.HOUR_OF_DAY,0);day.set(Calendar.MINUTE,0);day.set(Calendar.SECOND,0);day.set(Calendar.MILLISECOND,0);
        int range=q.optInt("range",0);
        if(range==1)day.add(Calendar.DATE,1);
        if(range==3)day.add(Calendar.DATE,-30);
        long start=day.getTimeInMillis();day.add(Calendar.DATE,range==2?7:range==3?31:range==4?30:1);
        if(range==5){
          java.time.ZoneId zone=java.time.ZoneId.systemDefault();
          start=java.time.LocalDate.parse(q.getString("from")).atStartOfDay(zone).toInstant().toEpochMilli();
          day.setTimeInMillis(java.time.LocalDate.parse(q.getString("to")).plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli());
          if(day.getTimeInMillis()<=start||day.getTimeInMillis()-start>367L*86400000L)throw new IllegalArgumentException();
        }
        String filter=q.optString("calendarId","");boolean clipped=false;
        StringBuilder result=new StringBuilder();
        DateFormat fmt=DateFormat.getDateTimeInstance(DateFormat.SHORT,DateFormat.SHORT);
        try(Cursor c=Instances.query(app.getContentResolver(),new String[]{Instances.TITLE,Instances.BEGIN,Instances.END,Instances.ALL_DAY,Instances.CALENDAR_ID},start,day.getTimeInMillis())){
          while(c!=null&&c.moveToNext()){
            if(!filter.isEmpty()&&!Arrays.asList(filter.split(",")).contains(c.getString(4)))continue;
            if(result.length()>48000){clipped=true;break;}
            if(c.getInt(3)==1){
              DateFormat all=DateFormat.getDateInstance(DateFormat.SHORT);all.setTimeZone(TimeZone.getTimeZone("UTC"));
              result.append(all.format(new Date(c.getLong(1)))).append(" · All day");
            }else result.append(fmt.format(new Date(c.getLong(1)))).append(" – ").append(fmt.format(new Date(c.getLong(2))));
            result.append(" · ").append(c.getString(0)).append("\n");
          }
        }
        bridge.reply(id,result.substring(0,Math.min(50000,result.length()))+((clipped||result.length()>50000)?"\nMore events omitted. Choose a shorter date range.":""),"");
      }catch(Exception e){bridge.reply(id,"","Check calendar access and dates (up to one year).");}
    });
  }
}
