'use strict';
(() => {
  // Local renderer only. Never let model output load links or images, or supply HTML.
  const md = typeof window.markdownit === 'function'
    ? window.markdownit({html: false, breaks: true, linkify: false, maxNesting: 16})
        .disable(['image', 'link', 'autolink', 'reference'])
    : null;
  if (md) {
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
