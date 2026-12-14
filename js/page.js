// Pages made in the admin: page.html?p=<slug>
import { $, esc, safeUrl, youtubeId, waLink, UI } from './util.js';
import { loadContent } from './data.js';
import { applyTheme, renderChrome, formHTML, bindForms } from './chrome.js';

const paras = t => esc(t).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

/** Outside tools run in a sandboxed frame, so they can never touch this site or the admin login. */
function embed(b) {
  const code = String(b.code || '').trim();
  const src = /^https:\/\/\S+$/i.test(code) ? code
    : /^<iframe[\s\S]*<\/iframe>$/i.test(code) ? new DOMParser().parseFromString(code, 'text/html').querySelector('iframe')?.getAttribute('src') : '';
  const f = document.createElement('iframe');
  f.title = b.title || 'Embedded tool';
  f.setAttribute('loading', 'lazy');
  f.height = Math.min(2000, Math.max(120, +b.height || 420));
  if (src) {
    let u; try { u = new URL(src, location.href); } catch { return ''; }
    if (u.protocol !== 'https:' || u.origin === location.origin) return '';
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
    f.setAttribute('src', u.href);
  } else if (code) {
    f.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups');
    f.setAttribute('srcdoc', code);
  } else return '';
  return `<div class="b b--embed">${f.outerHTML}</div>`;
}
function block(b, c) {
  switch (b.type) {
    case 'text': return `<div class="b b--text">${b.title ? `<h2>${esc(b.title)}</h2>` : ''}${paras(b.text || '')}</div>`;
    case 'photo': return safeUrl(b.image) ? `<div class="b"><img src="${esc(safeUrl(b.image))}" alt="${esc(b.alt || '')}" loading="lazy"></div>` : '';
    case 'video': {
      const id = youtubeId(b.url), u = safeUrl(b.url);
      if (id) return `<div class="b b--video"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(b.title || 'Video')}" loading="lazy" allowfullscreen></iframe></div>`;
      return u ? `<div class="b"><a class="btn btn--gold" href="${esc(u)}" target="_blank" rel="noopener">${UI.play}${esc(b.title || 'Watch the video')}</a></div>` : '';
    }
    case 'faq': return `<div class="b faq"><div>${(b.items || []).map(f => `<details><summary>${esc(f.q)}${UI.down}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div>`;
    case 'button': return `<div class="b"><a class="btn btn--gold" href="${esc(safeUrl(b.url) || waLink(c.settings.contact.phone))}">${esc(b.label || 'Chat on WhatsApp')}</a></div>`;
    case 'form': return `<div class="b">${formHTML(c, b.title || undefined)}</div>`;
    case 'embed': return embed(b);
    default: return '';
  }
}
loadContent(c => {
  applyTheme(c.settings.accent);
  renderChrome(c, false);
  const p = c.pages.find(x => x.data.slug === new URLSearchParams(location.search).get('p'));
  document.title = (p ? p.data.title : 'Page not found') + ' | Prasanna AI Creations';
  $('#main').innerHTML = `<div class="wrap wrap--page">${p
    ? `<h1>${esc(p.data.title)}</h1>${(p.data.blocks || []).map(b => block(b, c)).join('')}`
    : '<h1>This page is not available</h1><p class="lead">It may have been moved or taken down.</p><a class="btn btn--gold" href="index.html">Go to the home page</a>'}</div>`;
  bindForms(c);
});
