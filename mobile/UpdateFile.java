package io.github.victorgeiger.guildswarmai;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

// Only the verified package is addressable, and only with a temporary read grant.
public final class UpdateFile extends ContentProvider {
  static final Uri URI=Uri.parse("content://io.github.victorgeiger.guildswarmai.upgrade/GuildSwarmAI.apk");
  static File apk(Context c){return new File(c.getCacheDir(),"upgrade.apk");}
  public boolean onCreate(){return true;}
  public String getType(Uri u){return URI.equals(u)?"application/vnd.android.package-archive":null;}
  public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{
    if(!URI.equals(u)||!"r".equals(mode))throw new FileNotFoundException();
    return ParcelFileDescriptor.open(apk(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
  }
  public Cursor query(Uri u,String[] projection,String selection,String[] args,String sort){
    if(!URI.equals(u))return null;
    if(projection==null)projection=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
    MatrixCursor cursor=new MatrixCursor(projection);
    MatrixCursor.RowBuilder row=cursor.newRow();
    for(String k:projection)row.add(OpenableColumns.DISPLAY_NAME.equals(k)?"GuildSwarmAI.apk":
      OpenableColumns.SIZE.equals(k)?Long.valueOf(apk(getContext()).length()):null);
    return cursor;
  }
  public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
  public int delete(Uri u,String s,String[] args){throw new UnsupportedOperationException();}
  public int update(Uri u,ContentValues v,String s,String[] args){throw new UnsupportedOperationException();}
}
