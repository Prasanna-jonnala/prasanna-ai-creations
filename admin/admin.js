import { $, $$, esc, safeUrl, icon, ICONS, digits, waLink, workKind, workCover, youtubeId } from '../js/util.js';
import { groups } from '../content/default.js';
import { withDefaults } from '../js/data.js';
import { openStore, TABLES } from '../js/store.js';

const app = $('#app');
let store, tab = 'enquiries', rows = {}, settings, showTrash = false, dirty = false;

/* ---------- small helpers ---------- */
let toastTimer;
function toast(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), undo ? 8000 : 4000);
  if (undo) $('button', t).onclick = () => { t.classList.remove('on'); undo(); };
}
function ask(title, text, yes, no = 'Cancel') {
  return new Promise(done => {
    const d = document.createElement('dialog'); d.className = 'ask';
    d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn" value="no">${esc(no)}</button><button class="btn btn--danger" value="yes">${esc(yes)}</button></div>`;
    document.body.append(d); d.showModal();
    $$('button', d).forEach(b => b.onclick = () => d.close(b.value));
    d.onclose = () => { d.remove(); done(d.returnValue === 'yes'); };
  });
}
/** Runs a save with the button locked; shows the reason when it fails and keeps what was typed. */
async function busy(btn, label, job, errBox) {
  const old = btn?.innerHTML;
  if (btn) { if (btn.dataset.busy) return false; btn.dataset.busy = 1; btn.setAttribute('aria-disabled', 'true'); btn.textContent = label; }
  if (errBox) errBox.textContent = '';
  try { await job(); return true; }
  catch (e) { const m = (e.message || 'Something went wrong') + (/[.!]$/.test(e.message || '') ? '' : '.'); if (errBox) { errBox.textContent = m; errBox.scrollIntoView({ block: 'nearest' }); } else toast(m); return false; }
  finally { if (btn) { delete btn.dataset.busy; btn.removeAttribute('aria-disabled'); btn.innerHTML = old; } }
}
const uid = () => crypto.randomUUID().slice(0, 13);
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

/* ---------- form builder ----------
   A field: {k:'path', label, type, help, req, check(value, draft)}. Values live in `draft`. */
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const set = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => (a[k] ??= {}), o)[last] = v; };
let fid = 0;

function buildForm(host, fields, draft, onChange) {
  const errs = [];
  host.innerHTML = '';
  for (const f of fields) {
    if (f.type === 'heading') { host.insertAdjacentHTML('beforeend', `<h3 class="fh">${esc(f.label)}</h3>`); continue; }
    const id = 'x' + (++fid), box = document.createElement('div'); box.className = 'field field--' + (f.type || 'text');
    const val = get(draft, f.k), help = f.help ? `<p class="help" id="${id}h">${f.help}</p>` : '';
    const lab = `<label for="${id}">${esc(f.label)}${f.req || ['check', 'list', 'blocks'].includes(f.type) ? '' : ' <small>(optional)</small>'}</label>`;
    const desc = `aria-describedby="${f.help ? id + 'h ' : ''}${id}e"`;
    const change = v => { set(draft, f.k, v); onChange?.(f.k); };
    const err = `<p class="err" id="${id}e"></p>`;

    if (f.type === 'check') {
      box.innerHTML = `<label class="check"><input type="checkbox" id="${id}" ${val ? 'checked' : ''} ${desc}><span>${esc(f.label)}</span></label>${help}${err}`;
      $('input', box).onchange = e => change(e.target.checked);
    } else if (f.type === 'select') {
      box.innerHTML = `${lab.replace(' <small>(optional)</small>', '')}${help}<select id="${id}" ${desc}>${Object.entries(f.options).map(([v, t]) => `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${err}`;
      $('select', box).onchange = e => change(e.target.value);
    } else if (f.type === 'icon') {
      box.innerHTML = `<fieldset><legend>${esc(f.label)}</legend><div class="icons">${Object.keys(ICONS).map(n => `<label title="${n}"><input type="radio" name="${id}" value="${n}" ${n === val ? 'checked' : ''} aria-label="${n}">${icon(n)}</label>`).join('')}</div></fieldset>${err}`;
      $$('input', box).forEach(i => i.onchange = () => change(i.value));
    } else if (f.type === 'image') {
      const draw = () => {
        const u = safeUrl(get(draft, f.k)), shown = u && !/^(https?:|data:)/.test(u) ? '../' + u : u;
        box.innerHTML = `<span class="lab">${esc(f.label)} <small>(optional)</small></span>${help}<div class="imgrow">${u ? `<img src="${esc(shown)}" alt="Current photo">` : '<div class="noimg">No photo</div>'}
          <div><label class="btn" for="${id}">${u ? 'Change photo' : 'Choose a photo'}</label><input class="file" type="file" id="${id}" accept="image/jpeg,image/png,image/webp" ${desc}>${u ? '<button type="button" class="btn btn--text">Remove</button>' : ''}</div></div>${err}`;
        $('input', box).onchange = async e => {
          const file = e.target.files[0]; if (!file) return;
          await busy($('label.btn', box), 'Uploading…', async () => { change(await store.upload(file, f.max)); draw(); }, $('.err', box));
        };
        const rm = $('.btn--text', box); if (rm) rm.onclick = () => { change(''); draw(); };
      };
      draw();
    } else if (f.type === 'list' || f.type === 'blocks') {
      const blocks = f.type === 'blocks';
      const draw = focus => {
        const list = get(draft, f.k) || (set(draft, f.k, []), get(draft, f.k));
        box.innerHTML = `<span class="lab">${esc(f.label)}</span>${help}<div class="items"></div>
          ${blocks ? `<div class="adder"><span>Add a block:</span>${Object.entries(BLOCKS).map(([t, b]) => `<button type="button" class="btn btn--sm" data-add="${t}">${esc(b.label)}</button>`).join('')}</div>` : `<button type="button" class="btn btn--sm" data-add="1">${esc(f.add)}</button>`}${err}`;
        const items = $('.items', box);
        list.forEach((it, i) => {
          const el = document.createElement('div'); el.className = 'item';
          const name = blocks ? BLOCKS[it.type]?.label || it.type : `${f.one} ${i + 1}`;
          el.innerHTML = `<div class="item__top"><b>${esc(name)}</b><span><button type="button" class="ib" aria-label="Move ${esc(name)} up" ${i ? '' : 'disabled'}>↑</button><button type="button" class="ib" aria-label="Move ${esc(name)} down" ${i < list.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="ib ib--x" aria-label="Remove ${esc(name)}">✕</button></span></div><div class="item__in"></div>`;
          const [up, down, x] = $$('.ib', el), move = d => { list.splice(i + d, 0, list.splice(i, 1)[0]); onChange?.(f.k); draw(); };
          up.onclick = () => move(-1); down.onclick = () => move(1);
          x.onclick = () => { const [gone] = list.splice(i, 1); onChange?.(f.k); draw(); toast(name + ' removed.', () => { list.splice(i, 0, gone); draw(); }); };
          items.append(el);
          el._check = buildForm($('.item__in', el), blocks ? BLOCKS[it.type]?.fields || [] : f.fields, it, onChange);
        });
        $$('[data-add]', box).forEach(b => b.onclick = () => { list.push(blocks ? { type: b.dataset.add, ...(b.dataset.add === 'faq' ? { items: [{ q: '', a: '' }] } : {}) } : {}); onChange?.(f.k); draw(true); });
        if (focus) $('input,textarea', items.lastElementChild)?.focus();
      };
      draw();
      errs.push(() => $$(':scope > .items > .item', box).flatMap(el => el._check()));
    } else {
      const long = f.type === 'textarea' || f.type === 'code';
      const attrs = `id="${id}" ${desc} maxlength="${f.max || (long ? 5000 : 200)}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''}`;
      box.innerHTML = `${lab}${help}${long ? `<textarea ${attrs} rows="${f.rows || 4}" ${f.type === 'code' ? 'spellcheck="false" class="code"' : ''}>${esc(val)}</textarea>` : `<input ${attrs} type="${f.type || 'text'}" value="${esc(val ?? '')}">`}${err}`;
      $('input,textarea', box).oninput = e => change(f.lines ? e.target.value.split('\n') : e.target.value);
      if (f.lines) $('textarea', box).value = (val || []).join('\n');
    }
    host.append(box);
    if (f.req || f.check) {
      const input = $('input,textarea,select', box), msg = $('.err', box);
      const check = () => {
        const v = get(draft, f.k), m = f.req && !String(v ?? '').trim() ? (f.req === true ? `Add the ${f.label.toLowerCase()}.` : f.req) : f.check?.(v, draft) || '';
        msg.textContent = m; input?.setAttribute('aria-invalid', Boolean(m)); return m ? [input] : [];
      };
      errs.push(check);
      input?.addEventListener('blur', () => { if (String(get(draft, f.k) ?? '').trim()) check(); });
      input?.addEventListener('input', () => { if (msg.textContent) check(); });
    }
  }
  return () => errs.flatMap(f => f());
}
const link = v => v && !/^https?:\/\/\S+\.\S+/i.test(v.trim()) ? 'Paste the full link, starting with https://' : '';

/* ---------- what can be edited ---------- */
const BLOCKS = {
  text: { label: 'Text', fields: [{ k: 'title', label: 'Heading' }, { k: 'text', label: 'Text', type: 'textarea', rows: 6, max: 10000, req: 'Write the text, or remove this block.', help: 'Leave an empty line to start a new paragraph.' }] },
  photo: { label: 'Photo', fields: [{ k: 'image', label: 'Photo', type: 'image' }, { k: 'alt', label: 'What the photo shows', help: 'Read aloud to people who cannot see it.' }] },
  video: { label: 'Video', fields: [{ k: 'url', label: 'Video link', type: 'url', req: 'Paste the video link.', check: link, help: 'YouTube plays on the page. Other links open in a new tab.' }, { k: 'title', label: 'Video title' }] },
  faq: { label: 'Questions', fields: [{ k: 'items', label: 'Questions and answers', type: 'list', one: 'Question', add: 'Add a question', fields: [{ k: 'q', label: 'Question', req: true }, { k: 'a', label: 'Answer', type: 'textarea', rows: 3, req: true }] }] },
  button: { label: 'Button', fields: [{ k: 'label', label: 'Button text', req: true }, { k: 'url', label: 'Link', help: 'Leave empty to open your WhatsApp.', check: v => v && !safeUrl(v) ? 'This link cannot be used. Start it with https://' : '' }] },
  form: { label: 'Enquiry form', fields: [{ k: 'title', label: 'Form heading' }] },
  embed: { label: 'Outside tool', fields: [{ k: 'title', label: 'Name of the tool', req: true, ph: 'Booking calendar' }, { k: 'code', label: 'Link or embed code', type: 'code', rows: 5, max: 20000, req: 'Paste the link or code the tool gave you.', help: `Booking calendar, map, chatbot, form. Paste the link or embed code that the tool gives you.` }, { k: 'height', label: 'Height in pixels', type: 'number', ph: '420' }] }
};
const slugify = t => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const KINDS = {
  works: {
    title: 'Works', one: 'work', hint: 'Add a reel or YouTube link and it shows in the circle of work on the home page.', blank: () => ({ title: '', url: '', cover: '' }),
    fields: () => [
      { k: 'title', label: 'Title', req: true, ph: 'Birthday video for Krishna' },
      { k: 'url', label: 'Reel or video link', type: 'url', req: 'Paste the link to the reel or video.', check: link, help: 'In Instagram or YouTube, press Share, then Copy link, and paste it here.' },
      { k: 'cover', label: 'Cover photo', type: 'image', max: 900, help: 'Upload a screenshot of the reel. YouTube covers appear on their own.' }],
    thumb: d => { const c = workCover(d); return c ? `<img src="${esc(/^(https?:|data:)/.test(c) ? c : '../' + c)}" alt="">` : icon(workKind(d.url) === 'YouTube' ? 'video' : 'image'); },
    sub: d => workKind(d.url) + (safeUrl(d.cover) || youtubeId(d.url) ? '' : ' · no cover photo yet')
  },
  services: {
    title: 'Services', one: 'service', hint: 'These services show in the banner and in the dropdowns.', blank: () => ({ title: '', short: '', group: 'ai', icon: 'star', summary: '', image: '', options: [], inBanner: true, featured: false }),
    fields: () => [
      { k: 'title', label: 'Service name', req: true }, { k: 'short', label: 'Short name for the banner', max: 24, help: 'Up to 24 letters. The full name is used if this is empty.' },
      { k: 'summary', label: 'One-line description', type: 'textarea', rows: 2, max: 240, req: 'Write one line about this service.' },
      { k: 'group', label: 'Category', type: 'select', options: groups }, { k: 'icon', label: 'Icon', type: 'icon' },
      { k: 'options', label: 'Dropdown options', type: 'list', one: 'Option', add: 'Add an option', fields: [{ k: 't', label: 'Option name', req: 'Write the option name, or remove this option.' }, { k: 'd', label: 'One-line description' }] },
      { k: 'inBanner', label: 'Show in the banner animation', type: 'check' }, { k: 'featured', label: 'Show as a big card with its own menu column', type: 'check', help: 'Works best for two services.' },
      { k: 'image', label: 'Photo on the card', type: 'image', max: 1200 }],
    thumb: d => icon(d.icon), sub: d => `${groups[d.group] || ''} · ${d.options?.length || 0} options`
  },
  pages: {
    title: 'Pages', one: 'page', hint: 'Create a page, add blocks to it and show it in the menu.', blank: () => ({ title: '', slug: '', inMenu: true, blocks: [] }),
    fields: row => [
      { k: 'title', label: 'Page title', req: true, ph: 'Birthday packages' },
      { k: 'slug', label: 'Page address', ph: 'birthday-packages', help: 'Small English letters, numbers and dashes. Left empty, it is made from the title.', check: v => v && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) ? 'Use only small English letters, numbers and dashes, like birthday-packages' : v && rows.pages.some(p => p.id !== row.id && p.data.slug === v) ? 'Another page already uses this address. Choose a different one.' : '' },
      { k: 'inMenu', label: 'Show in the website menu', type: 'check' }, { k: 'blocks', label: 'Page content', type: 'blocks' }],
    prepare: (d, row) => { if (!d.slug) { const b = slugify(d.title) || 'page'; let s = b, n = 2; while (rows.pages.some(p => p.id !== row.id && p.data.slug === s)) s = b + '-' + n++; d.slug = s; } },
    thumb: () => icon('book'), sub: d => `page.html?p=${d.slug}${d.inMenu ? ' · in the menu' : ''}`, view: d => '../page.html?p=' + encodeURIComponent(d.slug)
  }
};
const SETTINGS = [
  { type: 'heading', label: 'Logo and colour' },
  { k: 'brand.logo', label: 'Logo', type: 'image', max: 400, help: 'Use the original black and gold logo, square.' },
  { k: 'accent', label: 'Main colour', type: 'color', req: true, help: 'Your brand gold is #D4A017. Text stays readable whatever you choose.' },
  { k: 'brand.name', label: 'Name, first line', req: true }, { k: 'brand.sub', label: 'Name, second line' }, { k: 'brand.tagline', label: 'Tagline in the footer' },
  { type: 'heading', label: 'Banner' },
  { k: 'hero.eyebrow', label: 'Small line on top' }, { k: 'hero.line1', label: 'Headline', req: true, max: 90 }, { k: 'hero.line2', label: 'Headline in gold', max: 60 },
  { k: 'hero.lead', label: 'Short text', type: 'textarea', rows: 3, max: 260 }, { k: 'hero.button', label: 'Button text', req: true, max: 40 },
  { k: 'hero.message', label: 'WhatsApp message the button starts', type: 'textarea', rows: 2 }, { k: 'hero.facts', label: 'Short facts, one per line', type: 'textarea', rows: 3, lines: true },
  { type: 'heading', label: 'Contact' },
  { k: 'contact.phone', label: 'WhatsApp number', type: 'tel', req: true, check: v => digits(v).length < 11 ? 'Add the country code too, like +91 80748 08009' : '' },
  { k: 'contact.email', label: 'Email', type: 'email', check: v => v && !/^\S+@\S+\.\S+$/.test(v) ? 'Write the full email address, like name@gmail.com' : '' },
  { k: 'contact.instagram', label: 'Instagram link', type: 'url', check: link }, { k: 'contact.youtube', label: 'YouTube link', type: 'url', check: link },
  { type: 'heading', label: 'About' }, { k: 'about.title', label: 'Heading', req: true }, { k: 'about.text', label: 'Text', type: 'textarea', rows: 7 },
  { type: 'heading', label: 'Scrolling text' },
  { k: 'marquee.row1', label: 'First row, one per line', type: 'textarea', rows: 6, lines: true, help: 'The moving words below the work section.' },
  { k: 'marquee.row2', label: 'Second row, one per line', type: 'textarea', rows: 6, lines: true },
  { type: 'heading', label: 'Sections on the home page' },
  ...Object.entries({ services: 'Services', work: 'Our latest work', marquee: 'Scrolling text', demo: 'Example chat', about: 'About and how we work', faq: 'Questions', contact: 'Contact' }).map(([k, label]) => ({ k: 'sections.' + k, label, type: 'check' })),
  { type: 'heading', label: 'Questions and answers' },
  { k: 'faq', label: 'Shown in the Questions section', type: 'list', one: 'Question', add: 'Add a question', fields: [{ k: 'q', label: 'Question', req: true }, { k: 'a', label: 'Answer', type: 'textarea', rows: 3, req: true }] }
];

/* ---------- screens ---------- */
function loginView() {
  const live = store.mode === 'live';
  app.innerHTML = `<main class="login"><img src="../images/logo-full.jpg" alt="Prasanna AI Creations" width="180" height="180"><h1>Admin login</h1>${live ? `
    <form novalidate><div class="field"><label for="em">Email</label><input id="em" type="email" autocomplete="username" required></div>
    <div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required></div>
    <p class="err" role="alert"></p><button class="btn btn--gold">Log in</button><button class="btn btn--text" type="button" id="forgot">Forgot password</button></form>`
    : `<p>The website is not connected to a database yet, so there is no password. Changes stay in this browser and nobody else sees them.</p><p>This is practice mode. You can try everything here.</p><form><button class="btn btn--gold">Open practice admin</button></form>`}
    <a class="back" href="../">Back to the website</a></main>`;
  const form = $('form'), err = $('.err');
  form.onsubmit = async e => {
    e.preventDefault();
    if (live && (!$('#em').value.trim() || !$('#pw').value)) { err.textContent = 'Type your email and password.'; return ($('#em').value.trim() ? $('#pw') : $('#em')).focus(); }
    if (await busy($('.btn--gold', form), 'Logging in…', () => store.signIn($('#em')?.value.trim(), $('#pw')?.value), err)) start();
  };
  if (live) $('#forgot').onclick = async e => {
    const em = $('#em').value.trim();
    if (!em) { err.textContent = 'Type your email first, then press Forgot password.'; return $('#em').focus(); }
    if (await busy(e.target, 'Sending…', () => store.resetPassword(em), err)) toast('If this email has an account, a reset link is on its way.');
  };
}
function passwordDialog() {
  const d = document.createElement('dialog'); d.className = 'ask';
  d.innerHTML = `<form novalidate><h2>Choose a new password</h2><div class="field"><label for="np">New password</label><p class="help" id="nph">At least 10 characters.</p><input id="np" type="password" autocomplete="new-password" aria-describedby="nph"></div><p class="err" role="alert"></p><div class="row"><button class="btn" type="button">Cancel</button><button class="btn btn--gold">Save password</button></div></form>`;
  document.body.append(d); d.showModal(); d.onclose = () => d.remove();
  $('.row button', d).onclick = () => d.close();
  $('form', d).onsubmit = async e => {
    e.preventDefault(); const v = $('#np', d).value;
    if (v.length < 10) { $('.err', d).textContent = 'Use at least 10 characters.'; return $('#np', d).focus(); }
    if (await busy($('.btn--gold', d), 'Saving…', () => store.setPassword(v), $('.err', d))) { d.close(); toast('Password changed.'); start(); }
  };
}
async function loadAll() {
  for (const t of [...TABLES, 'enquiries']) rows[t] = await store.list(t);
  settings = withDefaults((await store.list('settings'))[0]?.data);
}
const TABS = { enquiries: ['Leads', 'mail'], works: ['Works', 'video'], services: ['Services', 'star'], pages: ['Pages', 'book'], settings: ['Settings', 'gear'] };
async function start() {
  const who = await store.session();
  if (!who) return loginView();
  try { localStorage.setItem('pai-admin-device', '1'); } catch {} // the website footer shows the admin link in this browser only
  app.innerHTML = '<p class="loading">Loading your website…</p>';
  try { if (!await store.ready()) await store.seed(); await loadAll(); }
  catch (e) { app.innerHTML = `<main class="login"><h1>The content did not load</h1><p>${esc(e.message)}</p><button class="btn btn--gold">Try again</button></main>`; $('button').onclick = start; return; }
  app.innerHTML = `<header class="top"><a class="top__logo" href="../" target="_blank"><img src="../images/logo-mark.png" alt="" width="40" height="40"><b>Admin</b></a>
      <div class="top__r"><a class="btn btn--sm" href="../" target="_blank">See the website</a><details class="menu"><summary class="btn btn--sm">Account</summary><div><p>${esc(who.email)}</p><button type="button" id="backup">Download a backup</button>${store.mode === 'live' ? '<button type="button" id="pass">Change password</button>' : '<button type="button" id="resetp">Start practice again</button>'}<button type="button" id="out">Log out</button></div></details></div></header>
    ${store.mode === 'practice' ? `<p class="note">Practice mode: changes stay in this browser only. Connect Supabase to change the live website.</p>` : ''}
    <div class="cols"><nav class="side" aria-label="Admin">${Object.entries(TABS).map(([k, [t, i]]) => `<button type="button" data-tab="${k}">${icon(i)}<span>${t}</span><em></em></button>`).join('')}</nav><main id="view" tabindex="-1"></main></div>`;
  $$('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
  $('#out').onclick = async () => { if (await leave()) { await store.signOut(); start(); } };
  $('#pass')?.addEventListener('click', passwordDialog);
  $('#resetp')?.addEventListener('click', async () => { if (await ask('Start practice again?', 'Everything you changed in practice mode will be replaced with the starting content.', 'Start again')) { dirty = false; await store.seed(); start(); } });
  $('#backup').onclick = async () => {
    await loadAll(); const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ saved: new Date().toISOString(), settings, ...rows }, null, 2)], { type: 'application/json' }));
    a.download = `prasanna-website-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  draw();
}
const leave = async () => !dirty || (await ask('Leave without saving?', 'Your changes on this screen have not been saved.', 'Discard changes', 'Keep editing') && !(dirty = false));
async function go(t) { if (!await leave()) return; tab = t; showTrash = false; draw(); $('#view').focus({ preventScroll: true }); scrollTo(0, 0); if (t === 'enquiries') refreshLeads(); }
function counts() { const n = rows.enquiries.filter(r => !r.deleted_at && r.status === 'New').length; $('[data-tab=enquiries] em').textContent = n || ''; }
function draw() {
  $$('[data-tab]').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === tab)); counts();
  tab === 'settings' ? settingsView() : tab === 'enquiries' ? enquiriesView() : listView();
}
const trashBtn = n => n || showTrash ? `<button type="button" class="btn btn--sm" id="trash">${showTrash ? 'Back to the list' : `Trash (${n})`}</button>` : '';

async function toTrash(t, r, name) {
  if (await busy(null, '', () => store.save(t, { ...r, deleted_at: new Date().toISOString() }))) {
    r.deleted_at = new Date().toISOString(); draw();
    toast(`${name} moved to the trash.`, async () => { if (await busy(null, '', () => store.save(t, { ...r, deleted_at: null }))) { r.deleted_at = null; draw(); } });
  }
}
function bindTrash(t, name) {
  const b = $('#trash'); if (b) b.onclick = () => { showTrash = !showTrash; draw(); };
  $$('[data-restore]').forEach(b => b.onclick = async () => { const r = rows[t].find(x => x.id === b.dataset.restore); if (await busy(b, 'Restoring…', () => store.save(t, { ...r, deleted_at: null }))) { r.deleted_at = null; draw(); toast(name(r) + ' is back.'); } });
  $$('[data-forever]').forEach(b => b.onclick = async () => { const r = rows[t].find(x => x.id === b.dataset.forever); if (!await ask(`Delete ${name(r)} forever?`, 'It cannot be brought back.', 'Delete forever', 'Keep it')) return; if (await busy(b, 'Deleting…', () => store.remove(t, r.id))) { rows[t] = rows[t].filter(x => x !== r); draw(); toast('Deleted forever.'); } });
}

function listView() {
  const K = KINDS[tab], t = tab, all = rows[t], live = all.filter(r => !r.deleted_at), bin = all.filter(r => r.deleted_at), list = showTrash ? bin : live;
  $('#view').innerHTML = `<div class="vh"><div><h1>${showTrash ? K.title + ' in the trash' : K.title}</h1><p>${K.hint}</p></div><div class="vh__r">${trashBtn(bin.length)}${showTrash ? '' : `<button type="button" class="btn btn--gold" id="add">Add a ${K.one}</button>`}</div></div>
    ${list.length ? `<ul class="list">${list.map((r, i) => `<li data-id="${esc(r.id)}" class="${r.published ? '' : 'is-off'}"><span class="th">${K.thumb(r.data)}</span><div class="li__t"><b>${esc(r.data.title)}</b><small>${esc(K.sub(r.data))}</small></div>
      ${showTrash ? `<div class="li__a"><button type="button" class="btn btn--sm" data-restore="${esc(r.id)}">Restore</button><button type="button" class="btn btn--sm btn--danger" data-forever="${esc(r.id)}">Delete forever</button></div>`
      : `<div class="li__a"><label class="switch"><input type="checkbox" ${r.published ? 'checked' : ''} aria-label="Show ${esc(r.data.title)} on the website"><i></i><span>${r.published ? 'On the website' : 'Hidden'}</span></label>
        <button type="button" class="ib" data-m="-1" aria-label="Move ${esc(r.data.title)} up" ${i ? '' : 'disabled'}>↑</button><button type="button" class="ib" data-m="1" aria-label="Move ${esc(r.data.title)} down" ${i < list.length - 1 ? '' : 'disabled'}>↓</button>
        ${K.view && r.published ? `<a class="btn btn--sm" href="${esc(K.view(r.data))}" target="_blank">View</a>` : ''}<button type="button" class="btn btn--sm" data-edit>Edit</button><button type="button" class="btn btn--sm btn--text" data-del>Delete</button></div>`}</li>`).join('')}</ul>`
    : `<div class="empty"><p>${showTrash ? 'The trash is empty.' : `No ${K.title.toLowerCase()} yet.`}</p>${showTrash ? '' : `<button type="button" class="btn btn--gold" id="add2">Add your first ${K.one}</button>`}</div>`}`;
  bindTrash(t, r => r.data.title);
  const add = () => editor(t, { id: uid(), sort: Math.max(-1, ...all.map(r => r.sort)) + 1, published: true, deleted_at: null, data: K.blank() }, true);
  ['#add', '#add2'].forEach(s => { const b = $(s); if (b) b.onclick = add; });
  if (showTrash) return;
  $$('.list li').forEach(li => {
    const r = live.find(x => x.id === li.dataset.id);
    $('[data-edit]', li).onclick = () => editor(t, r);
    $('[data-del]', li).onclick = () => toTrash(t, r, r.data.title);
    $('.switch input', li).onchange = async e => { const on = e.target.checked; if (await busy(null, '', () => store.save(t, { ...r, published: on }))) { r.published = on; draw(); toast(`${r.data.title} is ${on ? 'on the website' : 'hidden'}.`); } else e.target.checked = !on; };
    $$('[data-m]', li).forEach(b => b.onclick = async () => {
      const i = live.indexOf(r), d = +b.dataset.m, next = [...live]; next.splice(i + d, 0, next.splice(i, 1)[0]);
      const changed = next.map((x, k) => ({ ...x, sort: k })).filter(x => x.sort !== live.find(y => y.id === x.id).sort || true);
      if (await busy(null, '', () => store.save(t, changed))) { changed.forEach(c => { rows[t].find(x => x.id === c.id).sort = c.sort; }); rows[t].sort((a, b2) => a.sort - b2.sort); draw(); const again = $(`[data-id="${CSS.escape(r.id)}"] [data-m="${d}"]`); (again?.disabled ? $(`[data-id="${CSS.escape(r.id)}"] [data-edit]`) : again)?.focus(); }
    });
  });
}

function editor(t, row, isNew) {
  const K = KINDS[t], draft = structuredClone(row.data); let published = row.published;
  const d = document.createElement('dialog'); d.className = 'editor'; d.setAttribute('aria-label', (isNew ? 'Add a ' : 'Edit ') + K.one);
  d.innerHTML = `<form novalidate><header><h2>${isNew ? 'Add a ' + K.one : 'Edit ' + esc(row.data.title)}</h2><button type="button" class="ib" aria-label="Close">✕</button></header><div class="body"><div class="fields"></div></div>
    <footer><p class="err" role="alert"></p><label class="check"><input type="checkbox" ${published ? 'checked' : ''}><span>Show on the website</span></label><div class="row"><button type="button" class="btn">Cancel</button><button class="btn btn--gold">Save</button></div></footer></form>`;
  document.body.append(d);
  const validate = buildForm($('.fields', d), K.fields(row), draft, () => { dirty = true; });
  const close = async () => { if (await leave()) d.close(); };
  $('header .ib', d).onclick = close; $('footer .row button', d).onclick = close;
  $('footer .check input', d).onchange = e => { published = e.target.checked; dirty = true; };
  d.oncancel = e => { e.preventDefault(); close(); };
  d.onclose = () => { d.remove(); dirty = false; };
  $('form', d).onsubmit = async e => {
    e.preventDefault(); const bad = validate(), box = $('footer .err', d);
    if (bad.length) { box.textContent = bad.length === 1 ? 'One field needs your attention.' : `${bad.length} fields need your attention.`; bad[0]?.focus(); return; }
    K.prepare?.(draft, row);
    const next = { id: row.id, sort: row.sort, published, deleted_at: row.deleted_at ?? null, data: draft };
    if (await busy($('.btn--gold', d), 'Saving…', () => store.save(t, next), box)) {
      const i = rows[t].findIndex(x => x.id === row.id); if (i < 0) rows[t].push(next); else rows[t][i] = next;
      dirty = false; d.close(); draw(); toast(`${draft.title} saved${published ? '. It is on the website now.' : ' and hidden from the website.'}`);
    }
  };
  d.showModal(); $('.fields input,.fields textarea', d)?.focus();
}

function settingsView() {
  const draft = structuredClone(settings);
  $('#view').innerHTML = `<div class="vh"><div><h1>Settings</h1><p>Change the logo, colour, banner text, phone number and sections here.</p></div></div><form class="panel" novalidate><div class="fields"></div><div class="savebar"><p class="err" role="alert"></p><span class="state">No changes yet</span><button class="btn btn--gold">Save settings</button></div></form>`;
  const form = $('#view form'), state = $('.state', form);
  const validate = buildForm($('.fields', form), SETTINGS, draft, () => { dirty = true; state.textContent = 'Not saved yet'; });
  form.onsubmit = async e => {
    e.preventDefault(); const bad = validate(), box = $('.savebar .err', form);
    if (bad.length) { box.textContent = bad.length === 1 ? 'One field needs your attention.' : `${bad.length} fields need your attention.`; bad[0]?.focus(); return; }
    if (await busy($('.savebar .btn', form), 'Saving…', () => store.save('settings', { id: 'site', data: draft }), box)) { settings = structuredClone(draft); dirty = false; state.textContent = 'Saved'; toast('Settings saved. They are on the website now.'); }
  };
}

/* Leads: every enquiry from the website form. New and Replied are open; Closed is finished. */
const STATUS = { New: 'New', Replied: 'Replied', Closed: 'Closed' };
const FILTERS = { all: ['All leads', () => true], open: ['Open', r => r.status !== 'Closed'], closed: ['Closed', r => r.status === 'Closed'] };
let filter = 'all';
async function refreshLeads(btn) {
  return busy(btn, 'Checking…', async () => { const fresh = await store.list('enquiries'), changed = JSON.stringify(fresh) !== JSON.stringify(rows.enquiries); rows.enquiries = fresh; if (changed) tab === 'enquiries' ? draw() : counts(); });
}
function enquiriesView() {
  const all = rows.enquiries, live = all.filter(r => !r.deleted_at), bin = all.filter(r => r.deleted_at), list = showTrash ? bin : live.filter(FILTERS[filter][1]);
  const fresh = live.filter(r => r.status === 'New').length;
  const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const phone = p => { const n = digits(p).replace(/^0+/, ''); return n.length === 10 ? '91' + n : n; };
  const note = { all: 'received so far', open: fresh ? `${fresh} new, waiting for your reply` : 'no new ones waiting', closed: 'finished' };
  const none = { all: 'No leads yet. When someone fills in the form on your website, it shows here.', open: 'No open leads. Everything is closed.', closed: 'No closed leads yet. Change a lead to Closed when the work is agreed or finished.' };
  $('#view').innerHTML = `<div class="vh"><div><h1>${showTrash ? 'Leads in the trash' : 'Leads'}</h1><p>Everyone who fills in the form on your website shows here.</p></div><div class="vh__r">${trashBtn(bin.length)}${showTrash ? '' : '<button type="button" class="btn btn--sm" id="refresh">Check for new leads</button>'}</div></div>
    ${showTrash ? '' : `<div class="stats" role="group" aria-label="Show leads">${Object.entries(FILTERS).map(([k, [label, f]]) => `<button type="button" class="stat" data-f="${k}" aria-pressed="${k === filter}"><span>${label}</span><b>${live.filter(f).length}</b><small>${note[k]}</small></button>`).join('')}</div>`}
    ${list.length ? `<ul class="list list--enq">${list.map(r => `<li class="lead--${esc(r.status)}"><div class="li__t"><b>${esc(r.name)}</b><small>${esc(when(r.created_at))} · ${esc(r.service)}${r.phone ? ` · <a href="tel:${phone(r.phone).length > 10 ? '+' : ''}${phone(r.phone)}">${esc(r.phone)}</a>` : ''}</small><p>${esc(r.message)}</p></div><div class="li__a">${showTrash
      ? `<button type="button" class="btn btn--sm" data-restore="${esc(r.id)}">Restore</button><button type="button" class="btn btn--sm btn--danger" data-forever="${esc(r.id)}">Delete forever</button>`
      : `<select class="st st--${esc(r.status)}" data-st="${esc(r.id)}" aria-label="Status of the lead from ${esc(r.name)}">${Object.entries(STATUS).map(([v, t]) => `<option value="${v}"${v === r.status ? ' selected' : ''}>${t}</option>`).join('')}</select>${phone(r.phone).length > 10 ? `<a class="btn btn--sm" target="_blank" rel="noopener" href="${waLink(phone(r.phone), `Hi ${r.name}, this is Prasanna AI Creations. Thank you for your enquiry about ${r.service}.`)}">Reply on WhatsApp</a>` : ''}<button type="button" class="btn btn--sm btn--text" data-del="${esc(r.id)}">Delete</button>`}</div></li>`).join('')}</ul>`
    : `<div class="empty"><p>${showTrash ? 'The trash is empty.' : live.length ? none[filter] : none.all}</p></div>`}`;
  bindTrash('enquiries', r => 'the lead from ' + r.name);
  const b = $('#refresh'); if (b) b.onclick = async () => { const n = rows.enquiries.length; if (await refreshLeads(b)) { const more = rows.enquiries.length - n; toast(more > 0 ? `${more} new ${more === 1 ? 'lead' : 'leads'}.` : 'No new leads.'); } };
  $$('[data-f]').forEach(x => x.onclick = () => { filter = x.dataset.f; draw(); $(`[data-f=${filter}]`).focus(); });
  $$('[data-del]').forEach(x => x.onclick = () => { const r = all.find(y => y.id === x.dataset.del); toTrash('enquiries', r, 'The lead from ' + r.name); });
  const setStatus = async (r, s) => { if (!await busy(null, '', () => store.save('enquiries', { ...r, status: s }))) return false; r.status = s; draw(); ($(`[data-st="${CSS.escape(r.id)}"]`) || $(`[data-f=${filter}]`))?.focus(); return true; };
  $$('[data-st]').forEach(x => x.onchange = async () => {
    const r = all.find(y => y.id === x.dataset.st), old = r.status, s = x.value; x.disabled = true;
    if (await setStatus(r, s)) toast(`${r.name} is now ${STATUS[s]}.`, () => setStatus(r, old)); else { x.value = old; x.disabled = false; }
  });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#view') && !$('dialog[open]')) refreshLeads(); });

/* ---------- open ---------- */
try {
  store = await openStore();
  if (!store) app.innerHTML = `<main class="login"><img src="../images/logo-full.jpg" alt="Prasanna AI Creations" width="180" height="180"><h1>Admin is not set up yet</h1><p>Connect the website to its database first. The steps are in SETUP-TELUGU.md.</p><a class="btn btn--gold" href="../">Back to the website</a></main>`;
  else { store.onRecovery?.(passwordDialog); await start(); }
} catch (e) { app.innerHTML = `<main class="login"><h1>The admin panel did not open</h1><p>${esc(e.message)}</p></main>`; }
