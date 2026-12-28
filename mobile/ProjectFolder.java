package io.github.victorgeiger.guildswarmai;

import android.app.*;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import android.provider.DocumentsContract;
import android.provider.DocumentsContract.Document;
import android.util.Xml;
import org.json.*;
import org.xmlpull.v1.XmlPullParser;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.zip.*;

final class ProjectFolder {
 // Memory-only per-project text cache. Re-list the tree and check versions on each search.
 final Map<String,String> index=new LinkedHashMap<>();
 String indexedProject="";
 int cached;
 void clearIndex(){index.clear();cached=0;}
 final Bridge b;
 final ContentResolver cr;
 String pending, pendingKey;
 boolean writable;
 ProjectFolder(Bridge b){this.b=b;cr=b.app.getContentResolver();}
 String key(String project){
  if(!project.matches("[a-zA-Z0-9-]{1,64}"))throw new IllegalArgumentException();
  return "tree/"+project;
 }
 boolean handle(JSONObject q,String op,String id){
  if(!op.startsWith("folder"))return false;
  String k=key(q.optString("workspaceId"));
  if(op.equals("folderPick")){
   if(pending!=null||b.fileId!=null){b.reply(id,"","Picker busy");return true;}
   pending=id;pendingKey=k;writable=q.optBoolean("write");
   Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(65|(writable?2:0));
   try{b.app.startActivityForResult(i,729);}catch(Exception e){pending=null;b.reply(id,"","Folder picker unavailable.");}
   return true;
  }
  b.io.execute(()->{
   try{
    String raw=b.prefs.getString(k,"");
    if(op.equals("folderDisconnect")||op.equals("folderReadonly")){
     clearIndex();boolean off=op.equals("folderDisconnect");
     SharedPreferences.Editor edit=b.prefs.edit().remove(k+"/write");
     if(off)edit.remove(k);
     edit.commit();release(raw);
     b.reply(id,"ok","");return;
    }
    if(raw.isEmpty())throw new IOException();
    Uri tree=Uri.parse(raw);
    String root=DocumentsContract.getTreeDocumentId(tree);
    if(op.equals("folderWrite")){
     if(!b.prefs.getBoolean(k+"/write",false))throw new IOException();
     write(q,k,tree,root,id);return;
    }
    if(op.equals("folderInfo")){
     try(Cursor c=cr.query(doc(tree,root),new String[]{Document.COLUMN_DISPLAY_NAME},null,null,null)){
      if(c==null||!c.moveToFirst())throw new IOException();
      b.reply(id,new JSONObject().put("name",c.getString(0)).put("write",b.prefs.getBoolean(k+"/write",false)).toString(),"");
     }
     return;
    }
    if(!k.equals(indexedProject)||q.optBoolean("refresh")){clearIndex();indexedProject=k;}
    b.reply(id,scan(tree,root,q.optString("query"),q.optString("scope"),q.optString("target")),"");
   }catch(Exception ex){b.reply(id,"","Folder unavailable or permission lost. Reconnect a supported folder and check access.");}
  });
  return true;
 }
 void release(String raw){
  if(raw.isEmpty())return;
  int flags=3;
  for(Map.Entry<String,?> e:b.prefs.getAll().entrySet())if(e.getKey().startsWith("tree/")&&raw.equals(e.getValue())){
   flags&=~1;if(b.prefs.getBoolean(e.getKey()+"/write",false))flags=0;
  }
  for(int bit:new int[]{1,2})if((flags&bit)!=0)try{cr.releasePersistableUriPermission(Uri.parse(raw),bit);}catch(Exception ignored){}
 }
 void picked(int result,Intent data){
  String id=pending,k=pendingKey;pending=null;
  if(id==null)return;
  if(result!=Activity.RESULT_OK||data==null){b.reply(id,"","Cancelled");return;}
  try{
   Uri u=data.getData();
   if(!key(b.currentProject).equals(k)||!DocumentsContract.isTreeUri(u)||!"content".equals(u.getScheme()))throw new IOException();
   int flags=data.getFlags()&(writable?3:1);
   if((flags&1)==0)throw new IOException();
   cr.takePersistableUriPermission(u,flags);
   String old=b.prefs.getString(k,"");
   b.prefs.edit().putString(k,u.toString()).putBoolean(k+"/write",flags==3).commit();
   release(old);release(u.toString());
   b.reply(id,flags==3?"write":"read","");
  }catch(Exception ex){b.reply(id,"","Cannot retain this folder. Try a different location.");}
 }
 Uri doc(Uri tree,String id){return DocumentsContract.buildDocumentUriUsingTree(tree,id);}
 Cursor children(Uri tree,String id){
  return cr.query(DocumentsContract.buildChildDocumentsUriUsingTree(tree,id),
   new String[]{Document.COLUMN_DOCUMENT_ID,Document.COLUMN_DISPLAY_NAME,Document.COLUMN_MIME_TYPE,Document.COLUMN_SIZE,Document.COLUMN_LAST_MODIFIED},null,null,null);
 }
 void write(JSONObject q,String key,Uri tree,String root,String id)throws Exception{
  String name=q.getString("name").trim();
  if(!name.matches("[^/\\\\\\p{Cntrl}]{1,160}")||name.equals(".")||name.equals(".."))throw new IOException();
  boolean dir=q.optBoolean("directory");
  Uri target=null;
  String version="";
  try(Cursor c=children(tree,root)){
   if(c==null)throw new IOException();
   while(c.moveToNext())if(name.equalsIgnoreCase(c.getString(1))){
    if(c.isNull(4)||c.getLong(4)<=0){b.reply(id,"","Cannot verify file version. Use a new name.");return;}
    if(dir||Document.MIME_TYPE_DIR.equals(c.getString(2))||target!=null){b.reply(id,"","Name already in use. Choose a different name.");return;}
    target=doc(tree,c.getString(0));version=c.getString(0)+":"+c.getString(3)+":"+c.getString(4);
   }
  }
  if(target!=null&&!version.equals(q.optString("replace"))){
   b.reply(id,new JSONObject().put("conflict",version).toString(),"");return;
  }
  if(target==null&&q.has("replace"))throw new IOException();
  boolean binary=q.has("png")||q.has("parts")||q.optBoolean("raw")||name.toLowerCase(Locale.ROOT).matches(".*[.](pdf|docx)");
  ByteArrayOutputStream output=new ByteArrayOutputStream();
  if(!dir){if(binary)Workshop.write(q,output);else output.write(q.optString("text").getBytes(StandardCharsets.UTF_8));}
  if(!key(b.currentProject).equals(key)||!tree.toString().equals(b.prefs.getString(key,""))||!b.prefs.getBoolean(key+"/write",false))throw new IOException();
  if(target==null)target=DocumentsContract.createDocument(cr,doc(tree,root),dir?Document.MIME_TYPE_DIR:binary?Workshop.mime(q):name.endsWith(".csv")?"text/csv":name.endsWith(".json")?"application/json":name.endsWith(".html")?"text/html":"text/plain",name);
  if(target==null)throw new IOException();
  if(!dir)try(OutputStream out=cr.openOutputStream(target,"wt")){output.writeTo(out);}
  clearIndex();
  String savedName=name;
  try(Cursor c=cr.query(target,new String[]{Document.COLUMN_DISPLAY_NAME},null,null,null)){
   if(c!=null&&c.moveToFirst()&&!c.isNull(0))savedName=c.getString(0);
  }catch(Exception ignored){}
  b.reply(id,new JSONObject().put("savedName",savedName).toString(),"");
 }
 String scan(Uri tree,String root,String query,String scope,String target)throws Exception{
  ArrayDeque<String[]> todo=new ArrayDeque<>();todo.add(new String[]{root,""});
  Set<String> visited=new HashSet<>();List<String> notes=new ArrayList<>();
  TreeMap<Integer,List<String>> hits=new TreeMap<>(Collections.reverseOrder());
  Set<String> words=new LinkedHashSet<>();
  for(String word:query.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+"))if(word.length()>1&&!Arrays.asList("the","to","and","for","of","it","is","in","my","on","this","with","can","you","an","from","please").contains(word)&&words.size()<32)words.add(word);
  int files=0,read=0,chars=0,entries=0;
  long stop=SystemClock.elapsedRealtime()+90000;
  outer:while(!todo.isEmpty()){
   String[] dir=todo.remove();
   if(!visited.add(dir[0]))continue;
   try(Cursor c=children(tree,dir[0])){
    if(c==null)throw new IOException();
    while(c.moveToNext()){
     if(++entries>2000||SystemClock.elapsedRealtime()>stop){notes.add("Scan incomplete · time or 2,000 entry limit");break outer;}
     String id=c.getString(0),path=dir[1]+c.getString(1),type=c.getString(2);
     if(Document.MIME_TYPE_DIR.equals(type)){todo.add(new String[]{id,path+"/"});continue;}
     files++;
     if("list".equals(scope)){if(files<=300)notes.add(path);else if(files==301)notes.add("More than 300 files");continue;}
     if("read".equals(scope)&&!path.equals(target))continue;
     try{
      if(chars>=3000000||read>=300){notes.add(path+" · scan budget reached");continue;}
      if(c.getLong(3)>8388608){notes.add(path+" · over 8 MiB");continue;}
      if(type!=null&&type.startsWith("image/")){notes.add(path+" · use Chat photo with a vision model");continue;}
      String token=doc(tree,id).toString()+"@"+c.getLong(4)+":"+c.getLong(3);
      String body=index.get(token);
      if(body==null){
       body=extract(doc(tree,id),path.toLowerCase(Locale.ROOT),type);
       if(body!=null&&c.getLong(4)>0&&body.length()+cached<3000000){
        index.put(token,body);cached+=body.length();
       }
      }
      if(body==null||body.trim().isEmpty()){notes.add(path+" · no readable text");continue;}
      chars+=body.length();read++;
      String text=body.toLowerCase(Locale.ROOT),title=path.toLowerCase(Locale.ROOT);
      int score=0,first=-1;
      for(String word:words){
       if(title.contains(word))score+=4;
       int at=text.indexOf(word);if(at>=0){score++;if(first<0||at<first)first=at;}
      }
      int start=Math.max(0,first-350),end=Math.min(body.length(),start+3500);
      String excerpt=path+"\n"+(start>0?"…":"")+body.substring(start,end)+(end<body.length()?"…":"");
      if(score>0||words.isEmpty())hits.computeIfAbsent(score,x->new ArrayList<>()).add(excerpt);
     }catch(Exception ex){notes.add(path+" · unsupported, offline or unreadable");}
    }
   }catch(Exception e){if(dir[0].equals(root))throw e;notes.add(dir[1]+" · access unavailable");}
  }
  StringBuilder result=new StringBuilder();int included=0;
  for(List<String> list:hits.values())for(String hit:list)if(result.length()+hit.length()<19000&&included<12){result.append(hit).append("\n\n");included++;}
  StringBuilder report=new StringBuilder(files+" files · "+read+" readable · "+included+" excerpts. ");
  if(read>included)report.append("Narrow your search for omitted files. ");
  for(String note:notes){if(report.length()>3000){report.append("\nFurther omissions hidden.");break;}report.append("\n").append(note);}
  return new JSONObject().put("report",report.toString()).put("excerpt",result.toString()).toString();
 }
 String extract(Uri uri,String name,String type)throws Exception{
  if(name.endsWith(".pdf")||"application/pdf".equals(type)){
   if(Build.VERSION.SDK_INT<35)throw new IOException();
   return Pdf.read(cr,uri);
  }
  boolean sheet=name.endsWith(".xlsx"),word=name.endsWith(".docx");
  if(name.endsWith(".xls")||name.endsWith(".doc"))return null;
  if(!sheet&&!word&&!name.matches(".*[.](txt|md|csv|tsv|json|xml|html?|js|java|py|css|yaml|yml|log)")&&(type==null||!type.startsWith("text/")))return null;
  try(InputStream in=cr.openInputStream(uri)){
   if(sheet||word)return office(in,sheet);
   String s=new String(bytes(in,8388608),StandardCharsets.UTF_8);
   if(name.endsWith(".csv")||name.endsWith(".tsv"))s=table(s,name.endsWith(".csv")?',':'\t');
   if(name.matches(".*[.]html?"))s=android.text.Html.fromHtml(s,0).toString();
   return s;
  }
 }
 static String table(String s,char sep){
  StringBuilder out=new StringBuilder();boolean quoted=false;
  for(int i=0;i<s.length();i++){
   char ch=s.charAt(i);
   if(ch=='"'){
    if(quoted&&i+1<s.length()&&s.charAt(i+1)=='"'){out.append(ch);i++;}
    else quoted=!quoted;
   }else if(!quoted&&ch==sep)out.append(" | ");
   else if(ch!='\r')out.append(ch);
  }
  return out.toString();
 }
 static class Pdf{
  static String read(ContentResolver cr,Uri uri)throws Exception{
   StringBuilder t=new StringBuilder();
   try(android.graphics.pdf.PdfRenderer pdf=new android.graphics.pdf.PdfRenderer(cr.openFileDescriptor(uri,"r"))){
    for(int i=0;i<pdf.getPageCount();i++){
     if(i>=150||t.length()>500000){t.append("… PDF truncated");break;}
     try(android.graphics.pdf.PdfRenderer.Page page=pdf.openPage(i)){
      for(android.graphics.pdf.content.PdfPageTextContent item:page.getTextContents())t.append(item.getText()).append('\n');
     }
    }
   }return t.toString();
  }
 }
 static byte[] bytes(InputStream in,int limit)throws IOException{
  ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
  while((n=in.read(buf))!=-1){if(out.size()+n>limit)throw new IOException();out.write(buf,0,n);}
  return out.toByteArray();
 }
 static String office(InputStream in,boolean sheet)throws Exception{
  Map<String,byte[]> parts=new TreeMap<>();int left=16777216,count=0;
  try(ZipInputStream zip=new ZipInputStream(in)){
   for(ZipEntry e;(e=zip.getNextEntry())!=null;){
    if(++count>1000)throw new IOException();
    byte[] data=bytes(zip,left);left-=data.length;
    if(e.getName().matches("word/document.xml|xl/(sharedStrings.xml|workbook.xml|_rels/workbook.xml.rels|worksheets/sheet[0-9]+.xml)"))parts.put(e.getName(),data);
   }
  }
  List<String> shared=new ArrayList<>();Map<String,String> labels=new HashMap<>(),rels=new HashMap<>();
  StringBuilder out=new StringBuilder();
  for(Map.Entry<String,byte[]> part:parts.entrySet()){
   String file=part.getKey();
   if(sheet!=file.startsWith("xl/"))continue;
   boolean dict=file.endsWith("sharedStrings.xml");
   if(file.contains("/worksheets/"))out.append("\n# ").append(labels.getOrDefault(rels.get(file),file)).append('\n');
   XmlPullParser p=Xml.newPullParser();p.setInput(new ByteArrayInputStream(part.getValue()),null);
   String kind="";StringBuilder item=new StringBuilder();
   for(int event=p.next();event!=XmlPullParser.END_DOCUMENT;event=p.next()){
    String tag=p.getName();
    if(event==XmlPullParser.START_TAG){
     if("Relationship".equals(tag)){
      String target=p.getAttributeValue(null,"Target");
      if(target!=null)rels.put(target.startsWith("/")?target.substring(1):"xl/"+target,p.getAttributeValue(null,"Id"));
     }
     if("sheet".equals(tag))for(int j=0;j<p.getAttributeCount();j++)if("id".equals(p.getAttributeName(j)))labels.put(p.getAttributeValue(j),p.getAttributeValue(null,"name"));
     if("c".equals(tag)){kind=p.getAttributeValue(null,"t");out.append(p.getAttributeValue(null,"r")).append('=');}
     if("t".equals(tag)||"v".equals(tag)){
      String value=p.nextText();
      if(dict)item.append(value);else out.append("s".equals(kind)?shared.get(Integer.parseInt(value)):value);
     }
    }else if(event==XmlPullParser.END_TAG){
     if("si".equals(tag)){shared.add(item.toString());item.setLength(0);}
     if("p".equals(tag)||"row".equals(tag))out.append('\n');
     if("c".equals(tag))out.append('\t');
    }
    if(out.length()>1000000)throw new IOException();
   }
  }return out.toString();
 }
}
