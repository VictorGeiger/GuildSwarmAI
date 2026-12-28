package io.github.victorgeiger.guildswarmai;

import android.app.AlertDialog;
import android.content.Intent;
import android.net.*;
import android.widget.EditText;
import org.json.JSONObject;

final class LinkSettings {
  private final Bridge b;
  private volatile String last="";
  LinkSettings(Bridge bridge){b=bridge;}
  private boolean wifi(){
    ConnectivityManager cm=b.app.getSystemService(ConnectivityManager.class);
    NetworkCapabilities c=cm.getNetworkCapabilities(cm.getActiveNetwork());
    if(c==null)return false;
    if(c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI))return true;
    if(c.hasTransport(NetworkCapabilities.TRANSPORT_VPN)){
      for(Network n:cm.getAllNetworks()){
        NetworkCapabilities nc=cm.getNetworkCapabilities(n);
        if(nc!=null&&nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI))return true;
      }
    }
    return false;
  }
  void intent(Intent i){
    if(i!=null&&Intent.ACTION_VIEW.equals(i.getAction())&&i.getData()!=null&&"pair".equals(i.getData().getHost())){
      String url=i.getDataString();i.setData(null);pair(url);
    }
  }
  String route(String provider)throws Exception{
    String value=b.key(provider,null);
    if(!provider.equals("Ollama")||!value.startsWith("{"))return value;
    GuildLink link=new GuildLink(value);last="";
    String host=link.select(wifi(),null);
    last=host.equals(link.home)?"Home Wi-Fi":"Tailscale";
    return link.key(host);
  }
  void action(String id,JSONObject q){
    String op=q.optString("action");
    if(op.equals("pair")){
      EditText field=new EditText(b.app);field.setHint("guildswarmai://pair/…");
      new AlertDialog.Builder(b.app).setTitle("Paste the PC pairing link").setView(field)
        .setPositiveButton("Review",(d,w)->pair(field.getText().toString().trim())).setNegativeButton("Cancel",null).show();
    }
    b.io.execute(()->{
      try{
        JSONObject result=new JSONObject();
        if(b.prefs.contains("Ollama")){
          String old=b.key("Ollama",null);
          if(old.startsWith("{")){
            GuildLink link=new GuildLink(old);
            if(op.equals("stop")){
              b.prefs.edit().remove("Ollama").apply();last="";
            }else{
              if(op.equals("mode")){
                String m=q.getString("mode");
                if(!m.matches("Auto|Home only|Tailscale only")||m.equals("Tailscale only")&&link.tail.equals("-"))throw new IllegalArgumentException();
                link.mode=m;b.key("Ollama",link.key(""));last="";
              }
              if(op.equals("test"))Provider.models("Ollama",route("Ollama"));
              result.put("paired",true).put("mode",link.mode).put("tail",!link.tail.equals("-")).put("last",last);
            }
          }
        }
        b.reply(id,result.toString(),"");
      }catch(Exception e){b.reply(id,"",e instanceof Provider.Failure?e.getMessage():"Check pairing, Ollama and installed models.");}
    });
  }
  void pair(String url){
    try{
      if(url.length()>200||!url.startsWith("guildswarmai://pair/"))throw new IllegalArgumentException();
      String[] parts=url.substring("guildswarmai://pair/".length()).split("/",-1);
      if(parts.length!=4||!parts[3].matches("[a-f0-9]{32}"))throw new IllegalArgumentException();
      GuildLink link=GuildLink.create(parts);
      String code=link.code();
      new AlertDialog.Builder(b.app).setTitle("Trust this PC for Ollama?")
        .setMessage("Only continue if you opened pairing on your own PC. Check that its ID starts with "+link.pin.substring(0,12)+". This replaces your current Ollama address. The PC receives your prompts.")
        .setNegativeButton("Cancel",null).setPositiveButton("Pair",(dialog,w)->{
          AlertDialog wait=new AlertDialog.Builder(b.app).setTitle("Check this code on your PC")
            .setMessage(code+"\nApprove only if it matches.").setCancelable(false).show();
          b.network.execute(()->{
            boolean ok=false;
            try{
              link.select(wifi(),parts[3]);b.key("Ollama",link.key(""));last="";ok=true;
            }catch(Exception ignored){}
            final boolean done=ok;
            b.app.runOnUiThread(()->{
              if(b.app.isDestroyed())return;
              wait.dismiss();
              b.toast(done?"Paired. Select Ollama in Settings and browse models.":"Pairing failed. Check Wi-Fi and request a new QR code.");
              b.app.refreshLink();
            });
          });
        }).show();
    }catch(Exception e){b.toast("Invalid pairing link.");}
  }
}
