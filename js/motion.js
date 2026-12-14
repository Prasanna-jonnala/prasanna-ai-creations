// Parallax while scrolling, and effects that follow the mouse. Off for touch (mouse parts) and for reduced motion.
import { $, $$, reduced } from './util.js';

export function mountMotion() {
  if (reduced()) return () => {};
  const off = new AbortController(), opt = { passive: true, signal: off.signal };
  const layers = [['.phone', .07], ['.about__logo', .07], ['.orbit', .045]].map(([s, k]) => [$(s), k]).filter(x => x[0]);
  const text = $('.hero__text');
  let queued = false;
  const scroll = () => {
    queued = false;
    const wide = innerWidth > 860, vh = innerHeight;
    if (text) text.style.translate = wide && scrollY < vh ? `0 ${(scrollY * .1).toFixed(1)}px` : '';
    for (const [el, k] of layers) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      el.style.translate = wide ? `0 ${Math.max(-40, Math.min(40, (r.top + r.height / 2 - vh / 2) * k)).toFixed(1)}px` : '';
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(scroll); } };
  addEventListener('scroll', ask, opt); addEventListener('resize', ask, opt); scroll();

  // soft gold light under the cursor on cards, and a small 3D tilt on the phone and the big logo
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest?.('.svc,.cc,.phone,.about__logo'); if (!el) return;
    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    el.style.setProperty('--mx', x.toFixed(0) + 'px'); el.style.setProperty('--my', y.toFixed(0) + 'px');
    el.style.setProperty('--tx', ((x / r.width - .5) * 9).toFixed(2) + 'deg'); el.style.setProperty('--ty', ((.5 - y / r.height) * 7).toFixed(2) + 'deg');
  }, opt);
  return () => off.abort();
}
