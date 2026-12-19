using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Net.Http;

namespace GuildSwarmAI;

sealed class Guild : Form {
    const string Home = "https://guild.example/mobile.html";
    readonly WebView2 browser = new(){Dock=DockStyle.Fill};
    readonly string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GuildSwarmAI");
    readonly HttpClient http = new(new HttpClientHandler { AllowAutoRedirect=false }) { Timeout=TimeSpan.FromMinutes(9) };
    CancellationTokenSource active;
    [STAThread] static void Main(){
        ApplicationConfiguration.Initialize();
        Application.Run(new Guild());
    }
    Guild(){
        Text="GuildSwarmAI  ·  Windows Preview";
        Size=new(1320,850); MinimumSize=new(900,600);
        BackColor=Color.FromArgb(11,34,37);
        Controls.Add(browser);
        Shown+=Start;
    }
    async void Start(object sender,EventArgs args){
        try {
            Directory.CreateDirectory(root);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"Profile"));
            await browser.EnsureCoreWebView2Async(env);
            var web=browser.CoreWebView2;
            web.SetVirtualHostNameToFolderMapping("guild.example",Path.Combine(AppContext.BaseDirectory,"web"),CoreWebView2HostResourceAccessKind.DenyCors);
            web.Settings.AreHostObjectsAllowed=false;
            web.Settings.AreDevToolsEnabled=false;
            web.NavigationStarting+=(_,e)=>e.Cancel=e.Uri!=Home;
            web.NewWindowRequested+=(_,e)=>e.Handled=true;
            web.PermissionRequested+=(_,e)=>e.State=CoreWebView2PermissionState.Deny;
            web.WebMessageReceived+=Receive;
            await web.AddScriptToExecuteOnDocumentCreatedAsync(File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"desktop.js")));
            if(Environment.GetCommandLineArgs().Contains("--smoke")){
                web.NavigationCompleted+=async (_,ev)=>{
                    try {
                        if(!ev.IsSuccess)Environment.Exit(2);
                        await Task.Delay(700);
                        var result=await web.ExecuteScriptAsync("""
                            (() => {
                                if (!document.querySelector('nav button')) return 11;
                                if (!document.querySelector('#prompt, #space')) return 12;
                                if (!document.querySelector('footer').textContent.includes('Windows')) return 13;
                                if (typeof native !== 'function') return 14;
                                native('status',{provider:'Gemini'}).then(()=>document.body.dataset.ready='yes',()=>document.body.dataset.ready='no');
                                return 0;
                            })()
                            """);
                        if(result!="0")Environment.Exit(int.TryParse(result,out var code)?code:15);
                        for(int i=0;i<40;i++){
                            await Task.Delay(100);
                            var ready=await web.ExecuteScriptAsync("document.body.dataset.ready==='yes'");
                            if(ready=="true")Environment.Exit(0);
                        }
                        Environment.Exit(16);
                    } catch {Environment.Exit(4);}
                };
            }
            web.Navigate(Home);
        }catch(Exception ex){
            if(Environment.GetCommandLineArgs().Contains("--smoke"))Environment.Exit(5);
            MessageBox.Show("Check the Microsoft Edge WebView2 Runtime and application files. "+ex.Message);
            Close();
        }
    }
    async void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!=Home)return;
        JsonNode id=null;
        try {
            var q=JsonNode.Parse(e.WebMessageAsJson);
            id=q["id"];
            var value=await Handle(q);
            if(!IsDisposed)browser.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new{id,value}));
        }catch(Exception ex){
            var error=ex is InvalidDataException ? ex.Message : ex is OperationCanceledException ? "Cancelled or timed out." : "Request failed. Check your connection, key and model.";
            if(!IsDisposed)browser.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(new{id,error}));
        }
    }
    async Task<object> Handle(JsonNode q){
        var op=(string)q["op"];
        if(op=="stop"){active?.Cancel();return true;}
        if(op=="backup"){
            using var save=new SaveFileDialog{Filter="JSON backup|*.json",FileName="GuildSwarmAI.json"};
            if(save.ShowDialog(this)!=DialogResult.OK)throw new OperationCanceledException();
            File.WriteAllText(save.FileName,(string)q["text"]);return true;
        }
        if(op is "restore" or "attach"){
            using var open=new OpenFileDialog{Filter=op=="restore"?"Backup|*.json":"Text|*.txt;*.md;*.csv;*.json"};
            if(open.ShowDialog(this)!=DialogResult.OK)throw new OperationCanceledException();
            if(new FileInfo(open.FileName).Length>(op=="restore"?16777216:256000))throw new InvalidDataException("File too large.");
            return File.ReadAllText(open.FileName);
        }
        var p=(string)q["provider"];
        var url=p switch{
            "OpenAI"=>"https://api.openai.com/v1/",
            "OpenRouter"=>"https://openrouter.ai/api/v1/",
            "Gemini"=>"https://generativelanguage.googleapis.com/v1beta/openai/",
            "Anthropic"=>"https://api.anthropic.com/v1/",
            _=>throw new InvalidDataException("Unknown provider.")
        };
        var file=Path.Combine(root,p+".key");
        if(op=="status")return File.Exists(file);
        if(op=="key"){
            using var form=new Form{Text=p+" API key",ClientSize=new(460,115),StartPosition=FormStartPosition.CenterParent,FormBorderStyle=FormBorderStyle.FixedDialog};
            var input=new TextBox{UseSystemPasswordChar=true,Width=424,Left=16,Top=16};
            var save=new Button{Text="Save",DialogResult=DialogResult.OK,Left=350,Top=64,Height=32};
            var remove=new Button{Text="Remove key",DialogResult=DialogResult.No,Left=16,Top=64,Width=120,Height=32};
            form.Controls.AddRange([input,save,remove]);form.AcceptButton=save;
            var choice=form.ShowDialog(this);
            if(choice==DialogResult.No)File.Delete(file);
            if(choice==DialogResult.OK && input.Text.Trim().Length>0)
                File.WriteAllBytes(file,ProtectedData.Protect(Encoding.UTF8.GetBytes(input.Text.Trim()),null,DataProtectionScope.CurrentUser));
            return File.Exists(file);
        }
        if(op is not ("models" or "chat"))throw new InvalidDataException("Unsupported operation.");
        if(!File.Exists(file))throw new InvalidDataException("Add an API key in Settings.");
        var key=Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(file),null,DataProtectionScope.CurrentUser));
        bool claude=p=="Anthropic", chat=op=="chat";
        using var req=new HttpRequestMessage(chat?HttpMethod.Post:HttpMethod.Get,url+(!chat?"models":claude?"messages":"chat/completions"));
        if(claude){
            req.Headers.Add("x-api-key",key);
            req.Headers.Add("anthropic-version","2023-06-01");
        }else req.Headers.Authorization=new("Bearer",key);
        using var cancel=new CancellationTokenSource();
        if(chat){
            var messages=q["messages"].DeepClone().AsArray();
            var body=new JsonObject{["model"]=(string)q["model"],["messages"]=messages};
            if(claude){body["system"]=(string)q["system"];body["max_tokens"]=4096;}
            else messages.Insert(0,new JsonObject{["role"]="system",["content"]=(string)q["system"]});
            if(p=="OpenAI" && (string)q["effort"] is "low" or "medium" or "high")body["reasoning_effort"]=(string)q["effort"];
            req.Content=new StringContent(body.ToJsonString(),Encoding.UTF8,"application/json");
            active=cancel;
        }
        try{
            using var response=await http.SendAsync(req,cancel.Token);
            if(!response.IsSuccessStatusCode)throw new InvalidDataException(p+" returned HTTP "+(int)response.StatusCode+". Check model, key and quota.");
            var data=JsonNode.Parse(await response.Content.ReadAsStringAsync(cancel.Token));
            if(!chat)return JsonSerializer.Serialize(data["data"].AsArray().Select(m=>((string)m["id"])?.Replace("models/","")));
            var answer=claude?string.Join("\n",data["content"].AsArray().Select(b=>(string)b["text"])):(string)data["choices"][0]["message"]["content"];
            if(string.IsNullOrWhiteSpace(answer))throw new InvalidDataException("No text returned.");
            return answer;
        }finally{if(active==cancel)active=null;}
    }
}
