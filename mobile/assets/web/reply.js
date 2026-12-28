'use strict';
(() => {
  // Local renderer only. Links require a tap. Raw HTML and image loading remain disabled.
  const md = typeof window.markdownit === 'function'
    ? window.markdownit({html: false, breaks: true, linkify: true, maxNesting: 16})
        .disable(['image', 'reference'])
    : null;
  if (md) {
    md.linkify.set({fuzzyLink:false,fuzzyEmail:false});
    md.validateLink=href=>{
      try{
        const url=new URL(href);
        return /^https?:\/\//i.test(href)&&!url.username&&!url.password&&url.hostname!=='appassets.androidplatform.net';
      }catch{return false}
    };
    md.core.ruler.push('compactURLs',state=>{
      for(const block of state.tokens){
        const tokens=block.children||[];
        for(let i=0;i<tokens.length;i++){
          if(tokens[i].type!=='link_open')continue;
          const link=tokens[i],href=link.attrGet('href'),url=new URL(href);
          link.attrSet('rel','noreferrer noopener');
          link.attrSet('title',href);
          link.attrSet('style','color:inherit;text-decoration:underline;overflow-wrap:anywhere');
          const label=tokens[i+1];
          if(label?.type==='text'&&tokens[i+2]?.type==='link_close'&&/^https?:\/\//i.test(label.content)){
            const path=url.pathname+url.search+url.hash;
            label.content=url.host+(path.length>25?path.slice(0,22)+'…':path==='/'?'':path);
          }
        }
      }
    });
    md.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0"><table>';
    md.renderer.rules.table_close = () => '</table></div>';
  }
  window.renderReply = value => {
    const source = String(value ?? '');
    if (md && source.length <= 120000) {
      try { return '<div class="reply">' + md.render(source) + '</div>'; }
      catch (_) { /* Preserve the reply even if the parser fails. */ }
    }
    const text = document.createElement('span');
    text.textContent = source;
    return text.innerHTML;
  };
})();
