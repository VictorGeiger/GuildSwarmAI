package io.github.victorgeiger.guildswarmai;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import android.widget.FrameLayout;
import android.net.Uri;
import java.io.*;
import java.util.*;
public final class Main extends Activity {
  private WebView web;
  private Bridge bridge;
  private static final String HOST="appassets.androidplatform.net";
  private static boolean local(Uri uri){return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());}
  private static String mime(String path){
    String ext=path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.US);
    switch(ext){
      case "js": case "mjs": return "application/javascript";
      case "html": return "text/html";
      case "css": return "text/css";
      case "json": return "application/json";
      case "woff2": return "font/woff2";
      case "wasm": return "application/wasm";
      case "svg": return "image/svg+xml";
      default: String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return type==null?"application/octet-stream":type;
    }
  }
  public void onCreate(Bundle b){
    super.onCreate(b);
    web=new WebView(this);
    web.setBackgroundColor(0xff07191c);
    WebSettings opts=web.getSettings();
    opts.setJavaScriptEnabled(true); opts.setDomStorageEnabled(true);
    opts.setAllowContentAccess(false);opts.setAllowFileAccess(false);
    opts.setTextZoom(100);
    web.setWebViewClient(new WebViewClient(){
      private boolean attached;
      @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap favicon){
        attached=false;
      }
      @Override public void onPageFinished(WebView v, String url){
        String home="https://"+HOST+"/mobile.html";
        if(!attached && home.equals(url) && home.equals(v.getUrl())){
          bridge.attach(v);
          attached=true;
        }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        Uri dest=r.getUrl();
        if(local(dest))return false;
        if(r.isForMainFrame()&&r.hasGesture()&&("https".equals(dest.getScheme())||"http".equals(dest.getScheme()))&&dest.getHost()!=null&&dest.getUserInfo()==null){
          try{startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,dest).addCategory(android.content.Intent.CATEGORY_BROWSABLE));}
          catch(android.content.ActivityNotFoundException e){android.widget.Toast.makeText(Main.this,"No browser available",android.widget.Toast.LENGTH_SHORT).show();}
        }
        return true;
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        Uri u=r.getUrl();
        String path=u.getPath();
        if(local(u)&&path!=null&&path.startsWith("/")&&!path.contains("..")&&r.getMethod().equals("GET")){
          try{
            return new WebResourceResponse(mime(path),null,getAssets().open("web"+path));
          }catch(IOException ignored){}
        }
        return new WebResourceResponse("text/plain","utf-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
      }
    });
    bridge=new Bridge(this);bridge.devices.accept(getIntent());
    // WebView draws its own viewport and does not reliably honour View padding.
    // Size its parent instead. Legacy devices use decor fitting + adjustResize.
    FrameLayout host=new FrameLayout(this);
    host.setBackgroundColor(0xff0b2225);
    host.addView(web, FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
    if(android.os.Build.VERSION.SDK_INT>=30){
      getWindow().setDecorFitsSystemWindows(false);
      host.setOnApplyWindowInsetsListener((view,insets)->{
        int mask=WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime();
        android.graphics.Insets safe=insets.getInsets(mask);
        view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
        return WindowInsets.CONSUMED;
      });
    }
    setContentView(host);
    host.requestApplyInsets();
    web.loadUrl("https://"+HOST+"/mobile.html");bridge.link.intent(getIntent());
  }
  void refreshLink(){web.evaluateJavascript("window.refreshGuildLink?.()",null);}
  void signalShare(){web.evaluateJavascript("window.checkShared?.()",null);}
  @Override protected void onNewIntent(android.content.Intent i){super.onNewIntent(i);bridge.devices.accept(i);bridge.link.intent(i);}
  @Override public void onBackPressed(){
    web.evaluateJavascript("window.mobileBack ? mobileBack() : false",r->{if(!"true".equals(r))moveTaskToBack(true);});
  }
  @Override protected void onActivityResult(int code,int result,android.content.Intent data){
    super.onActivityResult(code,result,data);bridge.fileResult(code,result,data);
  }
  @Override public void onRequestPermissionsResult(int code,String[] names,int[] grants){
    super.onRequestPermissionsResult(code,names,grants);
    bridge.devices.permission(code,grants.length>0&&grants[0]==0);
    if(code==701)bridge.voice.permission(grants.length>0&&grants[0]==0);
  }
  @Override protected void onStop(){bridge.voice.cancel();super.onStop();}
  protected void onPause(){if(bridge.voice.engine!=null)bridge.voice.cancel();web.evaluateJavascript("window.pausePets?.()",null);web.onPause();super.onPause();}
  protected void onResume(){super.onResume();web.onResume();CareAlarm.schedule(this,0);web.evaluateJavascript("window.resumePets?.()",null);}
  protected void onDestroy(){bridge.close();web.destroy();super.onDestroy();}
}
