export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

/** Only http(s), mailto, tel, #anchors and plain relative paths. Anything else becomes ''. */
export function safeUrl(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^(https?:|mailto:|tel:)/i.test(s)) return s;
  if (/^data:image\/(png|jpeg|webp);base64,/i.test(s)) return s;
  if (/^[\w#./?-]/.test(s) && !/^[^/?#]*:/.test(s) && !s.startsWith('//')) return s;
  return '';
}
export const digits = v => String(v ?? '').replace(/\D/g, '');
export const waLink = (phone, msg = '') => `https://wa.me/${digits(phone)}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;
export function youtubeId(url) {
  const m = String(url ?? '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return m ? m[1] : '';
}
export const workKind = url => youtubeId(url) || /youtube\.com/.test(url) ? 'YouTube' : /instagram\.com/.test(url) ? 'Instagram' : 'Website';
export const workCover = d => safeUrl(d.cover) || (youtubeId(d.url) ? `https://i.ytimg.com/vi/${youtubeId(d.url)}/hqdefault.jpg` : '');

/* 24px stroke icons, one family for the whole site */
export const ICONS = {
  chat: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1M15 4a5 5 0 0 1 5 5M15 7.5A1.5 1.5 0 0 1 16.5 9',
  bot: 'M5 9h14v10H5zM12 9V5M12 5a1 1 0 1 0 0-2 1 1 0 0 0 0 2M9 13v1.5M15 13v1.5M2.5 12.5v3M21.5 12.5v3',
  gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M12 3v2.5M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800',
  video: 'M3 6h12v12H3zM15 10.500l6-3.500v10l-6-3.500z',
  image: 'M4 4h16v16H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9.500a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600',
  music: 'M9 18V6l11-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M20 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0',
  mail: 'M3 6h18v13H3zM3 7l9 7 9-7',
  scissors: 'M6 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M6 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M8 8l12 10M8 16L20 6',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  mobile: 'M7 2.500h10v19H7zM11 18.500h2',
  star: 'M12 3l2.700 5.800 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.800z',
  heart: 'M12 20S4 15 4 9a4.200 4.200 0 0 1 8-2 4.200 4.200 0 0 1 8 2c0 6-8 11-8 11',
  calendar: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 14.500l2 2 4-4',
  book: 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z',
  chart: 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6'
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n] || ICONS.star}"/></svg>`;
export const UI = {
  down: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  play: '<svg class="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg class="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>',
  wa: '<svg class="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm5.300 14.200c-.200.600-1.300 1.200-1.800 1.200-.500.100-1 .200-3.400-.700-2.800-1.100-4.600-4-4.800-4.200-.100-.200-1.100-1.500-1.100-2.900s.700-2.100 1-2.400c.300-.300.600-.300.800-.300h.600c.200 0 .400 0 .600.500l.900 2.100c.100.200.100.400 0 .500l-.300.500-.400.500c-.100.100-.300.300-.100.600.200.300.800 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.300.100.500.100.600-.100l.900-1c.200-.300.400-.200.600-.100l2 .900c.300.100.500.200.500.300.100.200.100.700-.100 1.300Z"/></svg>',
  ig: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.300" cy="6.700" r="1" fill="currentColor" stroke="none"/></svg>',
  yt: '<svg class="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 8.200a3 3 0 0 0-2.100-2.100C18 5.600 12 5.600 12 5.600s-6 0-7.900.500A3 3 0 0 0 2 8.200 31 31 0 0 0 1.600 12 31 31 0 0 0 2 15.800a3 3 0 0 0 2.100 2.100c1.900.500 7.900.500 7.900.500s6 0 7.900-.500a3 3 0 0 0 2.100-2.100c.400-1.200.400-3.800.400-3.800s0-2.600-.400-3.800ZM10 15V9l5.200 3L10 15Z"/></svg>'
};
export const kindIcon = k => k === 'YouTube' ? UI.yt : k === 'Instagram' ? UI.ig : icon('globe');
