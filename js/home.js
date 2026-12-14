import { $, $$, esc, safeUrl, waLink, icon, UI, reduced } from './util.js';
import { groups } from '../content/default.js';
import { loadContent } from './data.js';
import { applyTheme, renderChrome, formHTML, bindForms } from './chrome.js';
import { mountHero } from './hero.js';
import { mountMotion } from './motion.js';
import { mountOrbit, tile } from './orbit.js';

const paras = t => esc(t).split(/\n{2,}/).map(p => `<p class="lead">${p.replace(/\n/g, '<br>')}</p>`).join('');

/* ---------- services ---------- */
const VISUAL = {
  chat: `<div class="v v--chat" aria-hidden="true"><p>Is Sunday open?</p><p>Yes, 10 AM to 2 PM. Shall I book a slot for you?</p><p>11:30 please</p></div>`,
  phone: `<div class="v v--call" aria-hidden="true"><span class="v__ic">${icon('phone')}</span><div><b>Incoming call answered</b><div class="wave">${Array.from({ length: 26 }, (_, i) => `<i style="--h:${(22 + 70 * Math.abs(Math.sin(i * 1.1) * Math.cos(i * .37))).toFixed(0)}%;--d:${((i % 7) * .09).toFixed(2)}s"></i>`).join('')}</div></div></div>`
};
function card(s) {
  const d = s.data, big = d.featured, id = 'opt-' + esc(s.id), opts = d.options || [], n = opts.length, img = safeUrl(d.image);
  const label = big ? `See ${n} types of ${esc(d.title)}` : `See ${n} option${n === 1 ? '' : 's'}`;
  return `<article class="svc${big ? ' svc--big' : ''}" id="svc-${esc(s.id)}">
    ${img ? `<img class="svc__img" src="${esc(img)}" alt="" loading="lazy">` : (big && VISUAL[d.icon]) || ''}
    <div class="svc__head"><span class="svc__ic">${icon(d.icon)}</span><h3>${esc(d.title)}</h3></div>
    <p>${esc(d.summary)}</p>
    ${n ? `<button class="more" type="button" aria-expanded="false" aria-controls="${id}"><span>${label}</span>${UI.down}</button>
    <div class="drop" id="${id}"><ul>${opts.map(o => `<li><b>${esc(o.t)}</b>${o.d ? `<span>${esc(o.d)}</span>` : ''}</li>`).join('')}</ul></div>` : ''}
  </article>`;
}
function servicesHTML(c) {
  const used = Object.keys(groups).filter(g => c.services.some(s => s.data.group === g));
  return `<section class="sec" id="services"><div class="wrap">
    <div class="head"><h2>Services for your business and your celebrations</h2><p class="lead">Open any service to see everything inside it.</p></div>
    <div class="tabs" role="tablist" aria-label="Service categories">${used.map((g, i) => `<button class="tab" type="button" role="tab" id="tab-${g}" aria-controls="panel-${g}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${esc(groups[g])}</button>`).join('')}</div>
    ${used.map((g, i) => {
      const l = c.services.filter(s => s.data.group === g);
      return `<div class="grid" role="tabpanel" id="panel-${g}" aria-labelledby="tab-${g}"${i ? ' hidden' : ''}>${[...l.filter(s => s.data.featured), ...l.filter(s => !s.data.featured)].map(card).join('')}</div>`;
    }).join('')}
  </div></section>`;
}
function bindServices() {
  const tabs = $$('.tab');
  const show = (t, focus) => {
    tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.onclick = () => show(t);
    t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); } };
  });
  const open = (el, on) => { el.classList.toggle('is-open', on); $('.more', el)?.setAttribute('aria-expanded', on); };
  $$('.svc').forEach(el => { const b = $('.more', el); if (b) b.onclick = () => open(el, !el.classList.contains('is-open')); });
  return id => { // from the banner, the menu or a shared link: show the right tab, open the dropdown
    const el = document.getElementById(id);
    if (!el?.classList.contains('svc')) return false;
    show($('#' + el.closest('.grid').getAttribute('aria-labelledby')));
    open(el, true);
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
    el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    return true;
  };
}

/* ---------- other sections ---------- */
const workHTML = () => `<section class="sec sec--alt" id="work"><div class="wrap">
  <div class="work"><div class="work__text"><h2>Our latest work</h2><p class="lead">Reels and videos from our studio. Choose a cover to see what it is, then watch it.</p><div class="now" aria-live="polite"></div>
    <button class="linkbtn" id="viewAll" type="button" aria-expanded="false" aria-controls="allWork">View all work as a list</button></div>
    <div class="orbit" role="group" aria-label="Latest work"></div></div>
  <div class="all" id="allWork" hidden></div></div></section>`;

/* Two rows that scroll in opposite directions. Each row is doubled so the loop has no gap. */
const marqueeHTML = m => {
  const row = (items, back) => {
    let l = (items || []).map(t => t.trim()).filter(Boolean); if (!l.length) return '';
    const real = l.length; while (l.length < 10) l = l.concat(l.slice(0, real));
    const set = dup => `<ul${dup ? ' aria-hidden="true"' : ''}>${l.map((t, i) => `<li${!dup && i >= real ? ' aria-hidden="true"' : ''}>${esc(t)}</li>`).join('')}</ul>`;
    return `<div class="mq__row${back ? ' mq__row--back' : ''}" style="--t:${l.length * 4.5}s"><div class="mq__track">${set()}${set(true)}</div></div>`;
  };
  return `<section class="mq" aria-label="Who we work for">${row(m.row1)}${row(m.row2, true)}${reduced() ? '' : `<button class="pausebtn pausebtn--dark" type="button" aria-label="Pause the scrolling text">${UI.pause}</button>`}</section>`;
};
function bindMarquee() {
  const el = $('.mq'), b = el && $('.pausebtn', el);
  if (b) b.onclick = () => { const p = el.classList.toggle('is-paused'); b.innerHTML = p ? UI.play : UI.pause; b.setAttribute('aria-label', p ? 'Play the scrolling text' : 'Pause the scrolling text'); };
}

const demoHTML = () => `<section class="sec" id="demo"><div class="wrap demo">
  <div class="phone"><div class="phone__top">${icon('bot')}<div><b>Dental clinic assistant</b><small>Example chat</small></div></div>
    <div class="chat">
      <div class="msg in">Hi, how much is teeth cleaning? Do you have an evening slot?<time>10:58 PM</time></div>
      <div class="msg out">Hello! Teeth cleaning is ₹800. Tomorrow evening, 6:15 PM and 7:00 PM are free. Which one shall I book?<time>10:58 PM</time></div>
      <div class="msg in">6:15 please. Name Ravi.<time>11:03 PM</time></div>
      <div class="msg out">Done, Ravi. You are confirmed for tomorrow at 6:15 PM. I will send you a reminder.<time>11:04 PM</time></div>
    </div></div>
  <div><h2>Booked at 11:04 PM, while the clinic was closed</h2>
    <p class="lead">The agent answers from your own prices and timings, books the slot and hands anything unusual to your staff.</p>
    <ol class="flow"><li>${icon('chat')}<div><h3>The customer asks</h3><p>On WhatsApp, your website or a call, in the language they type.</p></div></li>
      <li>${icon('calendar')}<div><h3>The agent answers and books</h3><p>The slot goes on your calendar, the lead into your sheet.</p></div></li>
      <li>${icon('phone')}<div><h3>Your staff step in when needed</h3><p>With the full chat attached.</p></div></li></ol>
    <p class="te">Less work for your staff, and your customers still get replies 24/7.</p></div>
  </div></section>`;

const aboutHTML = s => `<section class="sec sec--alt" id="about"><div class="wrap about">
  <div class="about__logo"><img src="images/logo-full.jpg" alt="Prasanna AI Creations logo" width="900" height="900" loading="lazy"><i class="shine" aria-hidden="true"><i></i></i></div>
  <div><h2>${esc(s.about.title)}</h2>${paras(s.about.text)}
    <h3 class="steps__t">How we work</h3>
    <ol class="steps"><li><b>1</b><div><h4>Share your idea</h4><p>On WhatsApp or the form below.</p></div></li><li><b>2</b><div><h4>Choose the direction</h4><p>Service, style, scope and timeline.</p></div></li><li><b>3</b><div><h4>Create and review</h4><p>We make the agreed changes.</p></div></li><li><b>4</b><div><h4>Final delivery</h4><p>Your creation is sent, or your agent goes live.</p></div></li></ol></div>
  </div></section>`;

const faqHTML = s => `<section class="sec" id="faq"><div class="wrap faq"><h2>Questions before you message us</h2><div>${s.faq.map(f => `<details><summary>${esc(f.q)}${UI.down}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div></section>`;

function contactHTML(c) {
  const k = c.settings.contact;
  const row = (u, i, t, v) => u ? `<a class="cc" href="${esc(u)}"${/^http/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${i}<span><small>${t}</small><b>${esc(v)}</b></span></a>` : '';
  const handle = u => '@' + (String(u).split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop() || '').replace(/^@/, '');
  return `<section class="sec sec--alt" id="contact"><div class="wrap contact"><div><h2>Tell us about your idea</h2><p class="lead">Your business, your occasion, or just a question.</p>
    <div class="cards">${row(waLink(k.phone), UI.wa, 'WhatsApp', k.phone)}${row(k.email && 'mailto:' + k.email, icon('mail'), 'Email', k.email)}${row(safeUrl(k.instagram), UI.ig, 'Instagram', handle(k.instagram))}${row(safeUrl(k.youtube), UI.yt, 'YouTube', handle(k.youtube))}</div></div>
    ${formHTML(c)}</div></section>`;
}

/* ---------- render ---------- */
let cleanup = [], first = true;
function render(c) {
  cleanup.forEach(f => f()); cleanup = [];
  const s = c.settings, h = s.hero, on = k => s.sections[k] !== false, gold = applyTheme(s.accent);
  renderChrome(c, true);
  $('#heroText').innerHTML = `<p class="eyebrow">${esc(h.eyebrow)}</p><h1>${esc(h.line1)} <span>${esc(h.line2)}</span></h1><p class="lead">${esc(h.lead)}</p>
    <div class="actions"><a class="btn btn--gold" href="${waLink(s.contact.phone, h.message)}" target="_blank" rel="noopener">${UI.wa}${esc(h.button)}</a>${on('services') ? '<a class="btn btn--ghost" href="#services">See our services</a>' : ''}</div>
    <ul class="facts">${h.facts.filter(Boolean).map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
  $('#sections').innerHTML = [
    on('services') && servicesHTML(c), on('work') && c.works.length && workHTML(), on('marquee') && (s.marquee.row1.length || s.marquee.row2.length) && marqueeHTML(s.marquee), on('demo') && demoHTML(),
    on('about') && aboutHTML(s), on('faq') && s.faq.length && faqHTML(s), on('contact') && contactHTML(c)
  ].filter(Boolean).join('');
  const go = on('services') ? bindServices() : () => false;
  cleanup.push(mountHero($('#top'), on('services') ? c.services : [], gold));
  if ($('.orbit')) {
    cleanup.push(mountOrbit($('#work'), c.works, s.brand, s.contact.instagram));
    const all = $('#allWork'), btn = $('#viewAll');
    btn.onclick = () => {
      const show = all.hidden;
      if (show && !all.innerHTML) all.innerHTML = c.works.map(w => `<figure>${tile(w, 'cardtile')}<figcaption>${esc(w.data.title)}</figcaption></figure>`).join('');
      all.hidden = !show; btn.setAttribute('aria-expanded', show); btn.textContent = show ? 'Hide the list' : 'View all work as a list';
    };
  }
  bindMarquee();
  cleanup.push(mountMotion());
  bindForms(c);
  document.body.onclick = e => { const a = e.target.closest('a[href^="#svc-"]'); if (a && go(a.hash.slice(1))) { e.preventDefault(); history.replaceState(null, '', a.hash); } };
  if (first && location.hash) setTimeout(() => go(location.hash.slice(1)) || document.getElementById(location.hash.slice(1))?.scrollIntoView(), 60);
  first = false;
}
loadContent(render);
