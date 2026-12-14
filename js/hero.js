// Banner: the logo's circuit brain sends the services out, then brings them to the front one by one.
import { $, ICONS, icon, esc, UI, reduced } from './util.js';

const OUT = 'M100 14C112 4 130 8 134 20C150 18 162 30 160 44C176 50 182 68 174 82C184 96 178 116 162 120C158 136 138 142 126 132C120 146 106 146 100 138';
const TRACES = [
  [[100, 34], [112, 34], [122, 26]], [[100, 52], [118, 52], [130, 40], [146, 40]], [[100, 70], [126, 70], [138, 58], [162, 58]],
  [[100, 88], [134, 88], [144, 78], [167, 78]], [[100, 104], [126, 104], [134, 98], [164, 98]], [[100, 120], [116, 120], [125, 112], [146, 112]]
];
const ALL = [...TRACES, ...TRACES.map(t => t.map(([x, y]) => [200 - x, y])), [[100, 138], [100, 166]], [[92, 142], [92, 158]], [[108, 142], [108, 158]]];
const along = (pts, t) => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = t * seg.reduce((a, b) => a + b, 0), i = 0;
  while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
  const k = Math.min(1, d / seg[i]);
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
};

export function mountHero(section, services, gold) {
  const canvas = $('.hero__canvas', section), stage = $('.stage', section), text = $('.hero__text', section);
  const ctx = canvas.getContext('2d'), still = reduced(), rgba = a => `rgba(${gold.join(',')},${a})`;
  const list = services.filter(s => s.data.inBanner !== false).slice(0, 14);
  stage.innerHTML = list.map(s => `<a class="node" href="#svc-${esc(s.id)}"><span class="node__ic">${icon(s.data.icon)}</span><span class="node__label">${esc(s.data.short || s.data.title)}</span></a>`).join('')
    + (still ? '' : `<button class="pausebtn" type="button" aria-label="Pause animation">${UI.pause}</button>`);
  const nodes = [...stage.querySelectorAll('.node')].map((el, i) => ({ el, ic: el.firstElementChild, label: el.lastElementChild, f: 0, i, path: new Path2D(ICONS[list[i].data.icon] || ICONS.star) }));
  const ghosts = Array.from({ length: 22 }, (_, i) => ({ a: i * 2.399, t: i / 22, v: .07 + (i % 5) * .012, icon: i % 3 ? null : nodes.length ? nodes[i % nodes.length].path : null }));
  let W, H, cx, cy, rx, ry, dpr, box, brain, bs, raf = 0, last = 0, clock = 0, cur = still ? -1 : 0, hold = 0, paused = false, visible = true;
  let px = 0, py = 0, tx = 0, ty = 0; // where the mouse is, -1 to 1, followed smoothly

  function makeBrain() {
    bs = Math.min(rx, ry) * .9 / 100;
    const c = brain = document.createElement('canvas'), g = c.getContext('2d'), pad = 30;
    c.width = (200 * bs + pad * 2) * dpr; c.height = (180 * bs + pad * 2) * dpr;
    g.scale(dpr, dpr); g.translate(pad, pad); g.scale(bs, bs);
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = rgba(1); g.fillStyle = rgba(1);
    g.shadowColor = rgba(.8); g.shadowBlur = 10 * dpr;
    const o = new Path2D(OUT); g.lineWidth = 2.2; g.stroke(o);
    g.save(); g.translate(200, 0); g.scale(-1, 1); g.stroke(o); g.restore();
    g.lineWidth = 1.1; g.shadowBlur = 5 * dpr;
    g.beginPath(); g.moveTo(100, 14); g.lineTo(100, 138); g.stroke();
    ALL.forEach(t => { g.beginPath(); t.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); const e = t.at(-1); g.beginPath(); g.arc(e[0], e[1], 2.6, 0, 7); g.fill(); });
  }
  function layout() {
    const s = section.getBoundingClientRect(), r = stage.getBoundingClientRect(), t = text.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2); W = s.width; H = s.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    cx = r.left - s.left + r.width / 2; cy = r.top - s.top + r.height / 2;
    const half = nodes[0] ? nodes[0].ic.offsetWidth / 2 + (W > 860 ? 30 : 12) : 30; // room for the mouse parallax
    rx = r.width / 2 - half; ry = r.height / 2 - half;
    box = { l: t.left - s.left, r: t.right - s.left, t: t.top - s.top, b: t.bottom - s.top };
    nodes.forEach(n => { const a = -Math.PI / 2 + n.i * 2 * Math.PI / nodes.length, k = n.i % 2 ? .78 : 1; n.hx = Math.cos(a) * rx * k; n.hy = Math.sin(a) * ry * k; });
    makeBrain(); draw(0);
  }
  // nothing decorative is drawn over the words
  const clear = (x, y) => { const d = Math.hypot(Math.max(box.l - x, 0, x - box.r), Math.max(box.t - y, 0, y - box.b)); return Math.min(1, Math.max(0, (d - 14) / 90)); };

  function draw(dt) {
    const ease = 1 - Math.exp(-dt * 3.5); px += (tx - px) * ease; py += (ty - py) * ease;
    const lift = still || W <= 860 ? 0 : scrollY * .16;  // the far layer scrolls slower than the page
    const ox0 = cx, oy0 = cy;
    cx += px * 9; cy += py * 7 + lift;
    paint(dt, ox0, oy0);
    cx = ox0; cy = oy0;
  }
  function paint(dt, sx, sy) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
    const R = Math.max(rx, ry), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
    g.addColorStop(0, rgba(.2)); g.addColorStop(.45, rgba(.06)); g.addColorStop(1, rgba(0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    ghosts.forEach(p => { // small lights and icons flying out towards the viewer
      p.t += dt * p.v; if (p.t > 1) { p.t -= 1; p.a += 1.3; }
      const e = p.t * p.t, x = cx + Math.cos(p.a) * e * R * 1.7 + px * e * 60, y = cy + Math.sin(p.a) * e * R * 1.5 + py * e * 46;
      const al = Math.sin(Math.PI * p.t) * clear(x, y); if (al < .02) return;
      if (p.icon) {
        const s = 6 + e * 26; ctx.globalAlpha = al * .3; ctx.strokeStyle = rgba(1); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.stroke();
        ctx.save(); ctx.translate(x, y); ctx.scale(s / 22, s / 22); ctx.translate(-12, -12); ctx.lineWidth = 1.6; ctx.stroke(p.icon); ctx.restore();
      } else { ctx.globalAlpha = al * .75; ctx.fillStyle = rgba(1); ctx.beginPath(); ctx.arc(x, y, 1 + e * 2.4, 0, 7); ctx.fill(); }
    });
    ctx.globalAlpha = 1;

    let front = 0;
    nodes.forEach(n => {
      const target = n.i === cur ? 1 : 0;
      n.f += (target - n.f) * (1 - Math.exp(-dt * 4.2)); if (Math.abs(target - n.f) < .002) n.f = target;
      front = Math.max(front, n.f);
      const sway = still ? 0 : 1, near = n.i % 2 ? 12 : 24,
        hx = n.hx + Math.sin(clock * .7 + n.i * 1.7) * 6 * sway + px * near, hy = n.hy + Math.cos(clock * .6 + n.i * 2.1) * 6 * sway + py * near * .8;
      const ang = Math.atan2(hy, hx), x0 = cx + Math.cos(ang) * 84 * bs, y0 = cy + Math.sin(ang) * 66 * bs;
      ctx.strokeStyle = rgba(.16 * (1 - n.f)); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(cx + hx, cy + hy); ctx.stroke();
      if (!still) { const t = (clock * .35 + n.i * .37) % 1; ctx.fillStyle = rgba(Math.sin(Math.PI * t) * (1 - n.f)); ctx.beginPath(); ctx.arc(x0 + (cx + hx - x0) * t, y0 + (cy + hy - y0) * t, 2.2, 0, 7); ctx.fill(); }
      n.el.style.transform = `translate(-50%,-50%) translate(${(cx - sx + hx * (1 - n.f) + px * 16 * n.f).toFixed(1)}px,${(cy - sy + hy * (1 - n.f) + py * 12 * n.f).toFixed(1)}px)`;
      n.ic.style.transform = `scale(${(1 + n.f * 1.35 + (still ? 0 : Math.sin(clock * 1.6 + n.i) * .03)).toFixed(3)})`;
      n.el.style.zIndex = n.f > .05 ? 5 : 1;
      n.el.classList.toggle('is-front', n.f > .45);
    });
    ctx.globalAlpha = 1 - front * .72;
    const w = brain.width / dpr, h = brain.height / dpr, ox = cx - w / 2, oy = cy - h / 2 + 6 * bs;
    ctx.drawImage(brain, ox, oy, w, h);
    if (!still) ALL.forEach((t, i) => { const [x, y] = along(t, (clock * .5 + i * .23) % 1); ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(ox + 30 + x * bs, oy + 30 + y * bs, 1.8, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; hold += dt;
    if (hold > 2.7 && nodes.length) { hold = 0; cur = (cur + 1) % nodes.length; }
    draw(dt); raf = requestAnimationFrame(frame);
  }
  const run = () => { cancelAnimationFrame(raf); raf = 0; if (!still && !paused && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const btn = $('.pausebtn', stage);
  if (btn) btn.onclick = () => { paused = !paused; btn.innerHTML = paused ? UI.play : UI.pause; btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation'); run(); };
  const move = e => { if (e.pointerType !== 'mouse' || still) return; const r = section.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; };
  const rest = () => { tx = ty = 0; };
  section.addEventListener('pointermove', move); section.addEventListener('pointerleave', rest);
  const ro = new ResizeObserver(layout); ro.observe(section); ro.observe(stage);
  const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; run(); }); io.observe(section);
  layout(); run();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); section.removeEventListener('pointermove', move); section.removeEventListener('pointerleave', rest); };
}
