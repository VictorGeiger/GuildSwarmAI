package io.github.victorgeiger.guildswarmai;

import android.graphics.*;
import android.graphics.pdf.PdfDocument;
import android.text.*;
import android.util.Base64;
import java.io.*;
import java.net.URL;
import java.util.*;
import java.util.zip.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

/** Exports only to a stream selected through Android's document picker. */
final class Workshop {
  static String mime(JSONObject q){
    if(q.optBoolean("raw"))return "application/octet-stream";
    if(q.has("parts"))return "application/zip";
    if(q.has("png"))return "image/png";
    return q.optString("name").endsWith(".pdf")?"application/pdf":
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  static void write(JSONObject q,OutputStream out)throws Exception{
    String text=q.optString("text");
    if(q.optBoolean("raw")){out.write(Bridge.rawBytes(text));return;}
    if(q.has("png")){out.write(Base64.decode(q.getString("png"),Base64.DEFAULT));return;}
    if(q.optString("name").endsWith(".pdf")){
      PdfDocument doc=new PdfDocument();
      try{pages(text,doc,null,0);doc.writeTo(out);}finally{doc.close();}
      return;
    }
    try(ZipOutputStream z=new ZipOutputStream(out)){
      if(q.has("parts")){
        JSONArray parts=q.getJSONArray("parts");
        if(parts.length()<1||parts.length()>512)throw new IOException();
        Set<String> paths=new HashSet<>();
        for(int i=0;i<parts.length();i++){
          JSONObject part=parts.getJSONObject(i);
          String path=part.getString("path");
          if(!paths.add(path.toLowerCase(Locale.ROOT))||path.length()>170)throw new IOException();
          for(String p:path.split("/",-1)){
            if(!p.matches("[a-zA-Z0-9_.@+-][a-zA-Z0-9_.@+ -]{0,90}")||p.endsWith(".")||p.endsWith(" "))throw new IOException();
          }
          entry(z,path,part.getString("text"));
        }
      }else word(z,text);
    }
  }
  static void entry(ZipOutputStream z,String path,String body)throws IOException{
    z.putNextEntry(new ZipEntry(path));z.write(Bridge.rawBytes(body));z.closeEntry();
  }
  static String xml(String t){
    return t.replaceAll("[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f]","").replace("&","&amp;").replace("<","&lt;").replace(">","&gt;");
  }
  static final String NS="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  static void word(ZipOutputStream z,String text)throws IOException{
    entry(z,"[Content_Types].xml","<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/><Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/><Override PartName='/word/numbering.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml'/></Types>");
    String rel="<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
    entry(z,"_rels/.rels",rel+"officeDocument' Target='word/document.xml'/></Relationships>");
    entry(z,"word/_rels/document.xml.rels",rel+"numbering' Target='numbering.xml'/></Relationships>");
    entry(z,"word/numbering.xml","<w:numbering xmlns:w='"+NS+"'><w:abstractNum w:abstractNumId='0'><w:lvl w:ilvl='0'><w:start w:val='1'/><w:numFmt w:val='bullet'/><w:lvlText w:val='•'/><w:pPr><w:ind w:left='540' w:hanging='270'/></w:pPr></w:lvl></w:abstractNum><w:num w:numId='1'><w:abstractNumId w:val='0'/></w:num></w:numbering>");
    StringBuilder s=new StringBuilder("<w:document xmlns:w='"+NS+"'><w:body>");
    boolean table=false;
    for(String line:text.split("\\r?\\n")){
      if(line.startsWith("|")&&line.endsWith("|")&&line.length()>1){
        if(line.matches("[|: -]+"))continue;
        if(!table){
          int columns=line.substring(1,line.length()-1).split("\\|",-1).length;
          s.append("<w:tbl><w:tblPr><w:tblW w:w='5000' w:type='pct'/></w:tblPr><w:tblGrid>");
          for(int j=0;j<columns;j++)s.append("<w:gridCol w:w='"+(9000/columns)+"'/>");
          s.append("</w:tblGrid>");
        }
        table=true;s.append("<w:tr>");
        for(String cell:line.substring(1,line.length()-1).split("\\|",-1))
          s.append("<w:tc><w:p><w:r><w:t>").append(xml(cell.trim())).append("</w:t></w:r></w:p></w:tc>");
        s.append("</w:tr>");continue;
      }
      if(table){s.append("</w:tbl>");table=false;}
      boolean h=line.matches("^#{1,6} .*"),bullet=line.matches("^[-*] .*");
      s.append("<w:p><w:pPr>");
      if(h)s.append("<w:outlineLvl w:val='"+(line.indexOf(' ')-1)+"'/>");
      if(bullet)s.append("<w:numPr><w:ilvl w:val='0'/><w:numId w:val='1'/></w:numPr>");
      s.append("</w:pPr><w:r>");
      if(h)s.append("<w:rPr><w:b/><w:color w:val='174F50'/><w:sz w:val='32'/></w:rPr>");
      s.append("<w:t xml:space='preserve'>").append(xml(line.replaceFirst("^(#{1,6}|[-*]) ",""))).append("</w:t></w:r></w:p>");
    }
    if(table)s.append("</w:tbl><w:p/>");
    entry(z,"word/document.xml",s.append("</w:body></w:document>").toString());
  }
  static int pages(String text,PdfDocument doc,Canvas preview,int selected)throws Exception{
    if(text.length()>300000)throw new IOException();
    TextPaint ink=new TextPaint(Paint.ANTI_ALIAS_FLAG);ink.setTextSize(12);ink.setColor(0xff172c36);
    SpannableString body=new SpannableString(text);
    java.util.regex.Matcher headings=java.util.regex.Pattern.compile("(?m)^#{1,6} .+$").matcher(text);
    while(headings.find()){
      body.setSpan(new android.text.style.RelativeSizeSpan(1.4f),headings.start(),headings.end(),33);
      body.setSpan(new android.text.style.StyleSpan(Typeface.BOLD),headings.start(),headings.end(),33);
    }
    StaticLayout layout=StaticLayout.Builder.obtain(body,0,body.length(),ink,499).setLineSpacing(3,1).build();
    int count=0;
    for(int line=0;line<layout.getLineCount();){
      int start=layout.getLineTop(line++);
      while(line<layout.getLineCount()&&layout.getLineBottom(line)-start<=724)line++;
      int height=layout.getLineTop(line)-start;
      count++;
      if(doc==null&&selected!=count-1)continue;
      PdfDocument.Page page=doc==null?null:doc.startPage(new PdfDocument.PageInfo.Builder(595,842,count).create());
      Canvas c=page==null?preview:page.getCanvas();
      try{
        c.drawColor(Color.WHITE);c.drawText("GuildSwarmAI     /     "+count,48,810,ink);
        c.save();c.clipRect(48,48,547,48+height);c.translate(48,48-start);layout.draw(c);c.restore();
      }finally{if(page!=null)doc.finishPage(page);}
    }
    return count;
  }
  static String preview(JSONObject q)throws Exception{
    Bitmap b=Bitmap.createBitmap(595,842,Bitmap.Config.ARGB_8888);
    try{
      int n=pages(q.getString("text"),null,new Canvas(b),q.optInt("page"));
      ByteArrayOutputStream out=new ByteArrayOutputStream();
      b.compress(Bitmap.CompressFormat.PNG,100,out);
      return n+":"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP);
    }finally{b.recycle();}
  }
  static boolean supportedArt(String p,String m){
    return "OpenAI".equals(p)?m.matches("gpt-image-(1[.]5|2|2[.]5-(sunburst|flare))"):
      "Gemini".equals(p)&&m.matches("gemini-(2[.]5-flash-image|3(-pro|[.]1-flash)-image(-preview)?)");
  }
  static String artModels(String p,String key)throws Exception{
    HttpsURLConnection c=Provider.open(p,key,true);
    try{
      JSONObject catalogue=new JSONObject(Provider.read(c.getInputStream(),4000000));
      JSONArray all=catalogue.getJSONArray(p.equals("Gemini")?"models":"data"),out=new JSONArray();
      for(int i=0;i<all.length();i++){
        JSONObject row=all.getJSONObject(i);
        String model=row.optString("id",row.optString("name")).replaceFirst("^models/","");
        if(supportedArt(p,model))out.put(model);
      }
      return out.toString();
    }finally{c.disconnect();}
  }
  static String generate(JSONObject q,String key)throws Exception{
    boolean gem=q.getString("provider").equals("Gemini");
    String size=q.getString("size"),prompt=q.getString("prompt");
    String model=q.getString("model");
    if(!supportedArt(q.getString("provider"),model)||prompt.trim().isEmpty()||prompt.length()>4000)throw new IOException();
    if(!size.equals("1024x1024")&&(gem||!size.matches("1536x1024|1024x1536")))throw new IOException();
    JSONObject body=new JSONObject();
    if(gem)body.put("contents",new JSONArray().put(new JSONObject().put("parts",new JSONArray().put(new JSONObject().put("text",prompt)))))
      .put("generationConfig",new JSONObject().put("responseModalities",new JSONArray().put("IMAGE")).put("imageConfig",new JSONObject().put("aspectRatio","1:1")));
    else body.put("model",model).put("prompt",prompt).put("size",size).put("quality","medium").put("output_format","png");
    HttpsURLConnection c=(HttpsURLConnection)new URL(gem?"https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent":"https://api.openai.com/v1/images/generations").openConnection();
    try{
      c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(150000);
      c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
      c.setRequestProperty(gem?"x-goog-api-key":"Authorization",gem?key:"Bearer "+key);
      try(OutputStream o=c.getOutputStream()){o.write(Bridge.rawBytes(body.toString()));}
      if(c.getResponseCode()!=200)throw new IOException();
      JSONObject response=new JSONObject(Provider.read(c.getInputStream(),12000000));
      if(!gem)return response.getJSONArray("data").getJSONObject(0).getString("b64_json");
      JSONArray parts=response.getJSONArray("candidates").getJSONObject(0).getJSONObject("content").getJSONArray("parts");
      for(int i=0;i<parts.length();i++){
        JSONObject image=parts.getJSONObject(i).optJSONObject("inlineData");
        if(image!=null)return image.getString("data");
      }
      throw new IOException();
    }finally{c.disconnect();}
  }
}
