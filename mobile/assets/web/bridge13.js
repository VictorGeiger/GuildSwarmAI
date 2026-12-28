// Credentials and certificate pins never enter the shared workspace or its backup.
function guildLinkPanel(){
  const root=document.createElement('details');
  root.className='card';
  root.innerHTML='<summary><strong>GuildSwarm Bridge · Pair a PC</strong></summary><div></div>';
  document.querySelector('#connections').after(root);
  const box=root.querySelector('div');
  const desktop=location.protocol==='guild:';
  function add(tag,text,parent=box){
    const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
  }
  function button(text,action){
    const el=add('button',text);el.type='button';el.onclick=action;box.append(' ');
  }
  function choices(title,values,current){
    const label=add('label',title),select=add('select','',label);
    for(const value of values)select.add(new Option(value||'Off',value,false,current===value));
    return select;
  }
  let busy=false;
  async function act(action='status',extra={}){
    if(busy||!root.isConnected)return;
    busy=true;
    const message=add('p','Checking…');
    try{
      const data=JSON.parse(await native('guildLink',{action,...extra}));
      box.replaceChildren();
      if(desktop){
        const {home,tail,listening,paired,startup,models,qr,url,notice}=data;
        add('p',notice||(listening.length?'Listening on '+listening.join(' and ')+(paired?' · phone paired':' · waiting for pairing'):'Sharing is off.'));
        add('small','Open Ollama and install a local chat model. Keep this app running. Allow private networks only in Windows Firewall.');
        if(home.length){
          const lan=choices('Home address',home,listening.find(a=>home.includes(a)));
          const vpn=choices('Optional Tailscale',['',...tail],listening.find(a=>tail.includes(a))||'');
          button('Show pairing QR',()=>act('pair',{home:lan.value,tail:vpn.value}));
        }else add('p','Join a private home network to pair.');
        button('Test Ollama',()=>act('test'));
        button(startup?'Disable launch at sign-in':'Launch at sign-in',()=>act('startup'));
        if(paired||listening.length)button('Stop and revoke access',()=>act('stop'));
        if(models)add('p',(action==='test'?'Generation passed · ':'Local models · ')+models.join(', '));
        if(qr){
          add('p','Scan with your phone camera within two minutes. Check the PC ID and confirm the matching code here.');
          add('strong','PC ID · '+url.split('/')[5].slice(0,12));
          const image=add('img','');image.alt='Pair with this PC';image.src=qr;image.style.cssText='display:block;max-width:100%;margin:12px auto';
          const label=add('label','If scanning fails, copy this link into the Android pairing screen.');
          const input=add('input','',label);input.value=url;input.readOnly=true;input.onclick=()=>input.select();
        }
      }else{
        if(data.paired){
          add('p',data.last?'Last verified route · '+data.last:'Paired · choose Ollama and browse installed models.');
          const select=choices('Connection',['Auto','Home only',...(data.tail?['Tailscale only']:[])],data.mode);
          select.onchange=()=>act('mode',{mode:select.value});
          add('small','Auto prefers verified home Wi-Fi, then paired Tailscale. No cloud fallback. Re-pair if the PC address changes.');
          button('Test connection',()=>act('test'));
          button('Forget PC',()=>act('stop'));
        }
        add('p','In GuildSwarmAI on Windows open Settings → GuildSwarm Bridge. Scan the QR with your phone camera or paste the pairing link.');
        button('Paste pairing link',()=>act('pair'));
      }
    }catch(error){message.textContent=error.message||'Connection unavailable.'}
    finally{busy=false}
  }
  root.ontoggle=()=>{if(root.open)act()};
  window.refreshGuildLink=()=>{if(root.isConnected){keyStatus();if(root.open)act()}};
}
