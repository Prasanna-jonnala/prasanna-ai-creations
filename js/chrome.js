// Shared parts of every page: theme colour, navigation, footer, enquiry form.
import { $, $$, esc, safeUrl, waLink, icon, UI } from './util.js';
import { groups } from '../content/default.js';
import { saveEnquiry } from './data.js';

/* ---------- accent colour chosen in the admin ---------- */
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : [212, 160, 23];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export function applyTheme(accent) {
  const a = hex(accent), cream = [245, 239, 223], black = [10, 9, 8];
  let text = a, bright = mix(a, [255, 214, 92], .55);
  for (let t = 0; ratio(text, cream) < 5 && t < 1; t += .04) text = mix(a, black, t);      // small text on ivory stays readable
  for (let t = 0; ratio(bright, black) < 7 && t < 1; t += .04) bright = mix(bright, [255, 255, 255], t);
  const st = document.documentElement.style, rgb = c => c.join(' ');
  st.setProperty('--accent', rgb(a)); st.setProperty('--accent-text', rgb(text)); st.setProperty('--accent-bright', rgb(bright));
  st.setProperty('--on-accent', ratio(a, black) > ratio(a, [255, 255, 255]) ? '#0a0908' : '#ffffff');
  return bright;
}

/* ---------- navigation ---------- */
const logo = b => `<span class="logo__m"><img src="${esc(safeUrl(b.logo) || 'images/logo-mark.png')}" alt="" width="56" height="56"><i class="shine" aria-hidden="true"><i></i></i></span><span>${esc(b.name)}<small>${esc(b.sub)}</small></span>`;
const anchors = s => [['services', 'Services'], ['work', 'Work'], ['about', 'About'], ['faq', 'Questions'], ['contact', 'Contact']].filter(([id]) => s.sections[id] !== false);
const pageLinks = c => c.pages.filter(p => p.data.inMenu).map(p => `<a href="page.html?p=${encodeURIComponent(p.data.slug)}">${esc(p.data.title)}</a>`).join('');

export function renderChrome(c, home) {
  const s = c.settings, at = home ? '' : 'index.html', nav = $('#nav');
  const featured = c.services.filter(x => x.data.featured).slice(0, 2), rest = c.services.filter(x => !featured.includes(x));
  const link = x => `<a href="${at}#svc-${esc(x.id)}">${esc(x.data.title)}</a>`;
  nav.innerHTML = `<div class="wrap nav__in">
    <a class="logo" href="${at}#top" aria-label="${esc(s.brand.name + ' ' + s.brand.sub)}, home">${logo(s.brand)}</a>
    <nav class="nav__links" id="menu" aria-label="Main">
      ${s.sections.services === false ? '' : `<div class="dd"><button class="dd__btn" type="button" aria-expanded="false" aria-controls="mega">Services ${UI.down}</button>
        <div class="mega" id="mega">
          ${featured.map(x => `<div><a class="mega__head" href="${at}#svc-${esc(x.id)}">${icon(x.data.icon)}${esc(x.data.title)}</a>${x.data.options.map(op => `<a href="${at}#svc-${esc(x.id)}">${esc(op.t)}</a>`).join('')}</div>`).join('')}
          <div><span class="mega__head">${icon('star')}More services</span>${rest.map(link).join('')}</div>
        </div></div>`}
      ${anchors(s).filter(([id]) => id !== 'services').map(([id, t]) => `<a href="${at}#${id}">${t}</a>`).join('')}
      ${pageLinks(c)}
    </nav>
    <a class="btn btn--gold nav__cta" href="${waLink(s.contact.phone, 'Hi, I would like to talk about a project.')}" target="_blank" rel="noopener">${UI.wa}<span>Chat on WhatsApp</span></a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><span></span></button>
  </div>`;

  const burger = $('.burger', nav), dd = $('.dd', nav), ddBtn = $('.dd__btn', nav);
  const setMenu = open => { nav.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); document.body.style.overflow = open ? 'hidden' : ''; };
  const setDD = open => { dd?.classList.toggle('is-open', open); ddBtn?.setAttribute('aria-expanded', open); };
  setMenu(false);
  burger.onclick = () => setMenu(!nav.classList.contains('is-open'));
  if (ddBtn) ddBtn.onclick = () => setDD(!dd.classList.contains('is-open'));
  $$('.nav__links a', nav).forEach(a => a.addEventListener('click', () => { setMenu(false); setDD(false); }));
  document.onclick = e => { if (dd && !dd.contains(e.target)) setDD(false); };
  document.onkeydown = e => {
    if (e.key !== 'Escape') return;
    if (dd?.classList.contains('is-open')) { setDD(false); ddBtn.focus(); }
    else if (nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  };
  const solid = () => nav.classList.toggle('is-solid', !home || scrollY > 40);
  solid(); onscroll = solid;

  $('#foot').innerHTML = `<div class="wrap"><div class="foot__top">
      <div><a class="logo" href="${at}#top">${logo(s.brand)}</a><p>${esc(s.brand.tagline)}</p></div>
      <nav aria-label="Footer">${anchors(s).map(([id, t]) => `<a href="${at}#${id}">${t}</a>`).join('')}${pageLinks(c)}</nav>
      <div class="foot__social">${socials(s.contact)}</div></div>
    <div class="foot__base"><span>© ${new Date().getFullYear()} Prasanna AI Creations</span>${isAdminDevice() ? '<a href="admin/" rel="nofollow">Admin login</a>' : ''}</div></div>`;
}
/* The admin link shows only in a browser where the admin has logged in before. The password protects the panel, not this. */
const isAdminDevice = () => { try { return localStorage.getItem('pai-admin-device') === '1'; } catch { return false; } };
const socials = k => [[waLink(k.phone), UI.wa, 'WhatsApp'], [safeUrl(k.instagram), UI.ig, 'Instagram'], [safeUrl(k.youtube), UI.yt, 'YouTube']]
  .filter(x => x[0]).map(([u, i, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${t}">${i}</a>`).join('');

/* ---------- enquiry form ---------- */
let n = 0;
export function formHTML(c, title = 'Send a project enquiry') {
  const u = 'f' + (++n);
  const opts = Object.entries(groups).map(([g, label]) => {
    const list = c.services.filter(x => x.data.group === g);
    return list.length ? `<optgroup label="${esc(label)}">${list.map(x => `<option>${esc(x.data.title)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  return `<form class="form" data-enquiry novalidate>
    <h3>${esc(title)}</h3>
    <p>We use your details only to reply to you.</p>
    <div class="row2">
      <div class="field"><label for="${u}n">Your name</label><input id="${u}n" name="name" autocomplete="name" maxlength="100" required aria-describedby="${u}ne"><span class="err" id="${u}ne"></span></div>
      <div class="field"><label for="${u}p">WhatsApp number</label><input id="${u}p" name="phone" type="tel" autocomplete="tel" maxlength="30" required aria-describedby="${u}pe"><span class="err" id="${u}pe"></span></div>
    </div>
    <div class="field"><label for="${u}s">Service</label><select id="${u}s" name="service">${opts}<option>Something else</option></select></div>
    <div class="field"><label for="${u}m">Your idea</label><textarea id="${u}m" name="message" rows="4" maxlength="2000" required aria-describedby="${u}me" placeholder="Your business or occasion, and the date you need it by"></textarea><span class="err" id="${u}me"></span></div>
    <div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <div class="form__actions"><button class="btn btn--gold">Send enquiry</button></div>
    <div class="form__status" role="alert"></div></form>`;
}
export function bindForms(c) {
  $$('[data-enquiry]').forEach(form => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const v = k => form.elements[k].value.trim(), btn = $('.form__actions .btn', form), status = $('.form__status', form);
      if (btn.dataset.busy) return;
      let bad = null;
      const tel = v('phone').replace(/\D/g, '').length;
      [['name', 'Please add your name.', v('name')], ['phone', v('phone') ? 'Please check the number. It needs at least 10 digits.' : 'Please add your WhatsApp number so we can reply.', tel >= 10 && tel <= 15], ['message', 'Please tell us a little about your idea.', v('message')]].forEach(([k, msg, good]) => {
        const el = form.elements[k], ok = Boolean(good);
        el.setAttribute('aria-invalid', !ok); el.parentElement.querySelector('.err').textContent = ok ? '' : msg;
        if (!ok) bad ||= el;
      });
      if (bad) return bad.focus();
      if (v('website')) return; // filled only by spam robots
      const row = { name: v('name'), phone: v('phone'), service: v('service'), message: v('message') };
      const text = `Hi Prasanna AI Creations,\n\nName: ${row.name}\nPhone: ${row.phone || '-'}\nService: ${row.service}\n\n${row.message}`;
      const wa = `<a class="btn btn--line" href="${esc(waLink(c.settings.contact.phone, text))}" target="_blank" rel="noopener">${UI.wa}`;
      btn.dataset.busy = 1; btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Sending…'; status.innerHTML = '';
      const saved = await saveEnquiry(row);
      delete btn.dataset.busy; btn.removeAttribute('aria-disabled'); btn.textContent = 'Send enquiry';
      if (!saved) { status.innerHTML = `<p class="err">Your enquiry was not sent. Please try again, or send it on WhatsApp. What you typed is still here.</p>${wa}Send on WhatsApp</a>`; return; }
      const done = document.createElement('div');
      done.className = 'form sent'; done.tabIndex = -1; done.setAttribute('role', 'status');
      done.innerHTML = `<span class="sent__ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
        <h3>Your enquiry was sent successfully</h3><p>Thank you for contacting Prasanna AI Creations, ${esc(row.name)}. We have received your enquiry${row.service === 'Something else' ? '' : ' about ' + esc(row.service)}. We will get back to you soon.</p>
        <div class="form__actions">${wa}Also send on WhatsApp</a><button class="btn btn--text" type="button">Send another enquiry</button></div>`;
      form.reset(); form.replaceWith(done); done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      $('button', done).onclick = () => { done.replaceWith(form); form.elements.name.focus(); };
    });
  });
}
