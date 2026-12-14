// Latest work on two rings that turn in opposite directions. Covers stay upright.
import { $, $$, esc, safeUrl, workKind, workCover, kindIcon, UI, reduced } from './util.js';

const MAX = 20;
export const tile = (w, cls) => {
  const d = w.data, kind = workKind(d.url), cover = workCover(d);
  return `<a class="${cls}" href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener" aria-label="${esc(d.title)}, watch on ${kind}">
    ${cover ? `<img src="${esc(cover)}" alt="" loading="lazy">` : `<span class="nocover">${kindIcon(kind)}<b>${esc(d.title)}</b></span>`}
    <i class="playdot">${UI.play}</i></a>`;
};

export function mountOrbit(root, works, brand, instagram) {
  const list = works.slice(0, MAX), nIn = list.length < 5 ? 0 : Math.round(list.length * .44), still = reduced();
  // spread the items so neighbours on a ring differ
  const inner = list.filter((_, i) => i % 2 && i < nIn * 2), outer = list.filter(w => !inner.includes(w));
  const ring = (a, c) => a.map(w => tile(w, 'sat ' + c)).join('');
  const field = $('.orbit', root), info = $('.now', root);
  field.innerHTML = `<i class="ring ring--out"></i>${nIn ? '<i class="ring ring--in"></i>' : ''}${ring(outer, 'sat--out')}${ring(inner, 'sat--in')}
    <div class="core"><img src="${esc(safeUrl(brand.logo) || 'images/logo-mark.png')}" alt=""><b>${esc(brand.name)}<small>${esc(brand.sub)}</small></b><i class="shine" aria-hidden="true"><i></i></i></div>
    ${still ? '' : `<button class="pausebtn pausebtn--dark" type="button" aria-label="Pause rotation">${UI.pause}</button>`}`;
  const all = [...outer, ...inner], els = $$('.sat', field);
  const sats = els.map((el, i) => { const out = i < outer.length, n = out ? outer.length : inner.length, k = out ? i : i - outer.length; return { el, out, a: k * 2 * Math.PI / n + (out ? -Math.PI / 2 : 0) }; });
  let S = 0, rot = 0, sel = -1, paused = false, hover = false, focus = false, visible = true, raf = 0, last = 0;

  const place = () => sats.forEach((s, i) => {
    const w = s.el.offsetWidth, h = s.el.offsetHeight, r = s.out ? S / 2 - Math.max(w, h) / 2 - 2 : S * (nIn ? .24 : .3), a = s.a + (s.out ? rot : -rot * 1.25);
    s.el.style.transform = `translate(-50%,-50%) translate(${(Math.cos(a) * r).toFixed(1)}px,${(Math.sin(a) * r).toFixed(1)}px)${i === sel ? ' scale(1.2)' : ''}`;
  });
  const size = () => {
    S = field.clientWidth;
    const out = Math.min(S * .145, 2 * Math.PI * S * .42 / Math.max(outer.length, 1) * .72), inn = Math.min(S * .115, 2 * Math.PI * S * .24 / Math.max(inner.length, 1) * .72);
    field.style.setProperty('--out', out + 'px'); field.style.setProperty('--in', inn + 'px');
    place();
  };
  function select(i) {
    if (i === sel) return; sel = i;
    els.forEach((e, k) => e.classList.toggle('is-sel', k === i)); place();
    const d = all[i].data, kind = workKind(d.url), url = esc(safeUrl(d.url));
    info.innerHTML = `<p class="now__t">${esc(d.title)}</p><a class="btn btn--gold" href="${url}" target="_blank" rel="noopener">${UI.play}Watch on ${kind}</a>`;
  }
  let touch = false;
  els.forEach((el, i) => {
    el.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') select(i); });
    el.addEventListener('focus', () => { if (!touch) select(i); });
    el.addEventListener('click', e => { if (touch && sel !== i) { e.preventDefault(); select(i); } touch = false; }); // first tap shows it, second tap opens it
  });
  field.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hover = true; run(); } });
  field.addEventListener('pointerleave', () => { hover = false; run(); });
  field.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { focus = true; run(); } });
  field.addEventListener('focusout', () => { focus = false; run(); });

  const frame = now => { rot += Math.min(.05, (now - last) / 1000) * .11; last = now; place(); raf = requestAnimationFrame(frame); };
  function run() { cancelAnimationFrame(raf); if (!still && !paused && !hover && !focus && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const btn = $('.pausebtn', field);
  if (btn) btn.onclick = () => { paused = !paused; btn.innerHTML = paused ? UI.play : UI.pause; btn.setAttribute('aria-label', paused ? 'Play rotation' : 'Pause rotation'); run(); };
  const ig = safeUrl(instagram);
  if (ig) info.innerHTML = `<p class="now__t">More of our work</p><a class="btn btn--line" href="${esc(ig)}" target="_blank" rel="noopener">${UI.ig}Follow on Instagram</a>`;
  const ro = new ResizeObserver(size); ro.observe(field);
  const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; run(); }); io.observe(field);
  size(); run();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
}
