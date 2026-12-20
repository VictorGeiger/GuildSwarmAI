package io.github.victorgeiger.guildswarmai;

import android.Manifest;
import android.content.Intent;
import android.os.*;
import android.speech.*;
import android.webkit.WebMessage;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Locale;

// Created and used only on the activity's main thread. Each utterance owns its listener.
final class Dictation {
  final Bridge bridge;
  final Main app;
  final Handler handler=new Handler(Looper.getMainLooper());
  SpeechRecognizer engine;
  String request;
  boolean system, requesting;
  Dictation(Bridge b){ bridge=b;app=b.app; }

  void start(String id,boolean allowSystem){
    if(request!=null||requesting){bridge.reply(id,"","Microphone busy");return;}
    request=id;system=allowSystem;
    if(app.checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=0){
      requesting=true;
      app.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},701);
    }else listen();
  }
  void permission(boolean granted){
    requesting=false;
    if(request==null)return;
    if(granted)listen();
    else finish("","Microphone permission denied. Allow it in Android settings or continue typing.");
  }
  void pause(){
    if(engine==null){cancel();return;}
    try{engine.stopListening();handler.postDelayed(this::cancel,2200);}catch(RuntimeException ex){cancel();}
  }
  void cancel(){finish("","");}
  void finish(String text,String error){
    if(request==null)return;
    String id=request;request=null;
    handler.removeCallbacksAndMessages(null);
    SpeechRecognizer old=engine;engine=null;
    if(old!=null){
      try{old.cancel();}catch(RuntimeException ignored){}
      try{old.destroy();}catch(RuntimeException ignored){}
    }
    bridge.reply(id,text,error);
  }
  static String first(Bundle results){
    ArrayList<String> list=results==null?null:results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
    return list==null||list.isEmpty()||list.get(0)==null?"":list.get(0);
  }
  void listen(){
    final String id=request;
    try{
      if(!system){
        if(Build.VERSION.SDK_INT<31||!SpeechRecognizer.isOnDeviceRecognitionAvailable(app)){
          finish("","LOCAL_UNAVAILABLE");return;
        }
        engine=SpeechRecognizer.createOnDeviceSpeechRecognizer(app);
      }else{
        if(!SpeechRecognizer.isRecognitionAvailable(app)){finish("","No Android speech service available.");return;}
        engine=SpeechRecognizer.createSpeechRecognizer(app);
      }
      engine.setRecognitionListener(new RecognitionListener(){
        public void onReadyForSpeech(Bundle b){}
        public void onBeginningOfSpeech(){}
        public void onRmsChanged(float level){}
        public void onBufferReceived(byte[] buffer){}
        public void onEndOfSpeech(){}
        public void onEvent(int event,Bundle b){}
        public void onPartialResults(Bundle b){
          if(!id.equals(request)||first(b).isEmpty())return;
          try{bridge.port.postMessage(new WebMessage(new JSONObject().put("id",id).put("delta",first(b)).toString()));}
          catch(Exception ex){cancel();}
        }
        public void onResults(Bundle b){if(id.equals(request))finish(first(b),"");}
        public void onError(int code){
          if(!id.equals(request))return;
          if(code==6||code==7)finish("","No speech recognised. Tap the microphone to try again.");
          else if(code==9)finish("","Check microphone permission in Android settings.");
          else if(code==8)finish("","Microphone busy. Try again.");
          else finish("",system?"Android speech unavailable ("+code+"). Continue typing.":"LOCAL_UNAVAILABLE");
        }
      });
      Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE,Locale.getDefault().toLanguageTag())
        .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true)
        .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
      if(!system)i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
      handler.postDelayed(()->{if(id.equals(request))finish("","Dictation paused. Tap to resume.");},90000);
      engine.startListening(i);
    }catch(RuntimeException ex){finish("",system?"Speech service unavailable.":"LOCAL_UNAVAILABLE");}
  }
}
