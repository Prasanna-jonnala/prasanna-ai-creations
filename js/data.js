// Public content: shows defaults (or the last saved copy) at once, then refreshes from the database.
import defaults from '../content/default.js';
import { config } from '../config.js';
import { isLocal } from './util.js';

export const connected = Boolean(config.supabaseUrl && config.supabaseKey);
const CACHE = 'pai-content-v1', DEMO = 'pai-demo-v1';
const api = p => config.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/' + p;
const headers = { apikey: config.supabaseKey, 'Content-Type': 'application/json' };
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const live = rows => (rows || []).filter(r => r.published && !r.deleted_at).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));

/** Saved settings win; anything missing is filled from the defaults. */
export function withDefaults(s) {
  const out = {};
  for (const [k, d] of Object.entries(defaults.settings)) {
    const v = s?.[k];
    out[k] = d && typeof d === 'object' && !Array.isArray(d) ? { ...d, ...(v || {}) } : (v ?? d);
  }
  return out;
}
function fromDemo() {
  const d = read(DEMO);
  if (!d?.settings?.length) return null;
  return { settings: withDefaults(d.settings[0].data), services: live(d.services), works: live(d.works), pages: live(d.pages) };
}
const base = () => ({ ...defaults, settings: withDefaults(defaults.settings) });

export async function loadContent(render) {
  if (!connected) { render((isLocal && fromDemo()) || base()); return; }
  const cached = read(CACHE);
  render(cached || base());
  try {
    const get = async p => { const r = await fetch(api(p), { headers }); if (!r.ok) throw new Error(r.status); return r.json(); };
    const list = t => get(`${t}?select=id,sort,published,deleted_at,data&published=is.true&deleted_at=is.null&order=sort`);
    const [st, services, works, pages] = await Promise.all([get('settings?select=data&id=eq.site'), list('services'), list('works'), list('pages')]);
    if (!st.length) return; // database is connected but not filled yet
    const fresh = { settings: withDefaults(st[0].data), services, works, pages };
    if (JSON.stringify(fresh) !== JSON.stringify(cached)) {
      try { localStorage.setItem(CACHE, JSON.stringify(fresh)); } catch {}
      render(fresh);
    }
  } catch (e) { console.warn('Showing saved content: database not reachable.', e.message); }
}

/** Saves an enquiry. Returns false when it could not be saved. */
export async function saveEnquiry(e) {
  if (connected) {
    try { return (await fetch(api('enquiries'), { method: 'POST', keepalive: true, signal: AbortSignal.timeout(20000), headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify(e) })).ok; }
    catch { return false; }
  }
  if (isLocal) {
    const d = read(DEMO);
    if (!d) return false;
    (d.enquiries ||= []).unshift({ id: crypto.randomUUID(), created_at: new Date().toISOString(), status: 'New', deleted_at: null, ...e });
    localStorage.setItem(DEMO, JSON.stringify(d));
    return true;
  }
  return false;
}
