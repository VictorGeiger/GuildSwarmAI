package io.github.victorgeiger.guildswarmai;

import android.app.*;
import android.content.*;
import android.os.SystemClock;

public final class CareAlarm extends BroadcastReceiver {
  static final int ID=1200;
  static final String CHANNEL="guild-needs";
  static void schedule(Context c,long delay) {
    AlarmManager alarms=c.getSystemService(AlarmManager.class);
    PendingIntent event=PendingIntent.getBroadcast(c,ID,new Intent(c,CareAlarm.class),PendingIntent.FLAG_IMMUTABLE);
    alarms.cancel(event);
    c.getSystemService(NotificationManager.class).cancel(ID);
    long when=delay>0?SystemClock.elapsedRealtime()+Math.min(delay,86400000L):0;
    c.getSharedPreferences(CHANNEL,0).edit().putLong("due",when).apply();
    if(when>0)alarms.set(AlarmManager.ELAPSED_REALTIME,when,event);
  }
  @Override public void onReceive(Context c,Intent intent){
    SharedPreferences state=c.getSharedPreferences(CHANNEL,0);
    long due=state.getLong("due",0);
    if(due<=0||due>SystemClock.elapsedRealtime())return;
    state.edit().remove("due").apply();
    NotificationManager manager=c.getSystemService(NotificationManager.class);
    if(!manager.areNotificationsEnabled())return;
    manager.createNotificationChannel(new NotificationChannel(CHANNEL,"Guild Care",NotificationManager.IMPORTANCE_DEFAULT));
    PendingIntent open=PendingIntent.getActivity(c,ID,new Intent(c,Main.class),PendingIntent.FLAG_IMMUTABLE);
    try{
      manager.notify(ID,new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_info)
       .setContentTitle("A call from the Guild").setContentText("Your crew could use a little care.")
       .setContentIntent(open).setAutoCancel(true).build());
    }catch(SecurityException denied){ /* Permission may have changed. */ }
  }
}
