// Admin storage. Live: Supabase with a real login. Practice: this browser only, and only on localhost.
import defaults from '../content/default.js';
import { config } from '../config.js';
import { connected } from './data.js';
import { isLocal } from './util.js';

export const TABLES = ['services', 'works', 'pages'];
const DEMO = 'pai-demo-v1';
const seedRows = () => ({
  settings: [{ id: 'site', data: structuredClone(defaults.settings) }],
  ...Object.fromEntries(TABLES.map(t => [t, defaults[t].map((r, i) => ({ id: r.id, sort: i, published: true, deleted_at: null, data: structuredClone(r.data) }))]))
});

/** Shrinks a photo in the browser, so phone photos upload fast. Returns a WebP blob. */
export async function shrink(file, max = 1600) {
  if (!/^image\//.test(file.type)) throw new Error('This file is not a photo. Choose a JPG, PNG or WebP.');
  if (file.size > 25e6) throw new Error('This photo is over 25 MB. Choose a smaller one.');
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error('This photo could not be opened. Choose a JPG, PNG or WebP.'); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('This photo could not be prepared.')), 'image/webp', .85));
}

function practiceStore() {
  const read = () => JSON.parse(localStorage.getItem(DEMO) || '{}');
  const write = d => {
    try { localStorage.setItem(DEMO, JSON.stringify(d)); }
    catch { throw new Error('This browser is full. In practice mode, use fewer photos.'); }
  };
  return {
    mode: 'practice',
    async session() { return sessionStorage.getItem('pai-practice') ? { email: 'Practice mode' } : null; },
    async signIn() { sessionStorage.setItem('pai-practice', '1'); },
    async signOut() { sessionStorage.removeItem('pai-practice'); },
    async ready() { return Boolean(read().settings?.length); },
    async seed() { write({ enquiries: [], ...seedRows() }); },
    async list(t) { return structuredClone(read()[t] || []).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)); },
    async save(t, rows) {
      const d = read(), l = d[t] ||= [];
      for (const r of [rows].flat()) { const i = l.findIndex(x => x.id === r.id); if (i < 0) l.push(r); else l[i] = { ...l[i], ...r }; }
      write(d);
    },
    async remove(t, id) { const d = read(); d[t] = (d[t] || []).filter(x => x.id !== id); write(d); },
    async upload(file, max = 700) {
      const blob = await shrink(file, Math.min(max, 700));
      return new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); });
    }
  };
}

async function liveStore() {
  if (!window.supabase) await new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = new URL('../vendor/supabase-2.120.0.js', import.meta.url); s.onload = ok; s.onerror = () => no(new Error('The login library did not load. Reload the page.'));
    document.head.append(s);
  });
  let recovering = false, onRecovery = () => {};
  const db = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
  db.auth.onAuthStateChange(e => { if (e === 'PASSWORD_RECOVERY') { recovering = true; setTimeout(onRecovery); } });
  const run = async q => {
    const { data, error } = await q;
    if (!error) return data;
    if (/fetch|network/i.test(error.message)) throw new Error('No connection to the database. Check your internet and try again.');
    if (/jwt|expired/i.test(error.message)) throw new Error('Your login has expired. Log in again.');
    throw new Error(error.message);
  };
  const allowed = async () => (await run(db.rpc('is_admin'))) === true;
  return {
    mode: 'live',
    onRecovery(f) { onRecovery = f; if (recovering) f(); },
    async session() {
      const { data } = await db.auth.getSession();
      if (!data.session) return null;
      return recovering || await allowed() ? { email: data.session.user.email } : (await db.auth.signOut(), null);
    },
    async signIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw new Error(/invalid/i.test(error.message) ? 'That email and password do not match. Check both and try again.' : /fetch/i.test(error.message) ? 'No connection. Check your internet and try again.' : error.message);
      if (!await allowed()) { await db.auth.signOut(); throw new Error('This account is not an admin yet. See step 4 of the setup guide.'); }
    },
    async signOut() { await db.auth.signOut(); },
    async resetPassword(email) { const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw new Error(error.message); },
    async setPassword(password) { const { error } = await db.auth.updateUser({ password }); if (error) throw new Error(error.message); recovering = false; },
    async ready() { return (await run(db.from('settings').select('id'))).length > 0; },
    async seed() { const d = seedRows(); for (const t of TABLES) if (d[t].length) await run(db.from(t).upsert(d[t])); await run(db.from('settings').upsert(d.settings)); },
    async list(t) {
      if (t === 'enquiries') { // the database hands out 1000 rows at a time
        const out = [];
        for (let part, at = 0; !part || part.length === 1000; at += 1000) out.push(...part = await run(db.from(t).select('*').order('created_at', { ascending: false }).order('id').range(at, at + 999)));
        return out;
      }
      return run(t === 'settings' ? db.from(t).select('*') : db.from(t).select('*').order('sort'));
    },
    async save(t, rows) {
      if (t === 'enquiries') { for (const r of [rows].flat()) await run(db.from(t).update({ status: r.status, deleted_at: r.deleted_at }).eq('id', r.id)); return; }
      await run(db.from(t).upsert([rows].flat()));
    },
    async remove(t, id) { await run(db.from(t).delete().eq('id', id)); },
    async upload(file, max) {
      const blob = await shrink(file, max), path = crypto.randomUUID() + (blob.type === 'image/png' ? '.png' : '.webp');
      await run(db.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }));
      return db.storage.from('media').getPublicUrl(path).data.publicUrl;
    }
  };
}

/** null means: published site that is not connected to a database, so there is no admin to open. */
export const openStore = async () => connected ? liveStore() : isLocal ? practiceStore() : null;
