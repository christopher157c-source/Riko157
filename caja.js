// RIKOS: the box that opens on scroll. 12 painted keyframes (caja/caja-01..12) drawn on a canvas;
// scroll progress picks two neighbouring frames and crossfades them, so the motion stays smooth
// without generated in-between frames. Reduced motion: the last frame, still.
(() => {
  const sec = document.getElementById('caja');
  if (!sec) return;
  const canvas = sec.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const beats = [...sec.querySelectorAll('[data-beat]')];
  const N = 12;
  const force = new URLSearchParams(location.search).has('motion');
  const reduce = !force && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(screen.width, screen.height) < 820;
  const src = (i) => `caja/caja-${String(i + 1).padStart(2, '0')}${small ? '-sm' : ''}.webp`;
  const frames = new Array(N);
  let progress = reduce ? 1 : 0;
  let shown = -1;

  const load = (i) => new Promise((ok) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { frames[i] = im; ok(); };
    im.onerror = ok;
    im.src = src(i);
  });

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    shown = -1;
    draw();
  }

  // Cover the stage, but on tall screens keep at least 62% of the painting's width in view,
  // so the box is never cut off on a phone.
  function rect(im) {
    const cw = canvas.width, ch = canvas.height;
    const ar = im.naturalWidth / im.naturalHeight;
    let w = Math.max(cw, ch * ar);
    w = Math.min(w, cw / 0.62);
    const h = w / ar;
    // on a phone the painting sits at the bottom, leaving the top for the copy
    const y = h < ch ? (ch > cw * 0.8 ? ch - h : (ch - h) / 2) : (ch - h) / 2;
    return [(cw - w) / 2, y, w, h];
  }

  function paint(im, alpha) {
    if (!im) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, ...rect(im));
  }

  function draw() {
    const f = progress * (N - 1);
    const a = Math.floor(f), b = Math.min(a + 1, N - 1), t = f - a;
    const key = Math.round(f * 40);
    if (key === shown) return;
    shown = key;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#140c08';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const A = frames[a] || frames.slice(0, a + 1).reverse().find(Boolean);
    paint(A, 1);
    if (t > 0 && frames[b]) paint(frames[b], t * t * (3 - 2 * t));
    ctx.globalAlpha = 1;
    // soften the painting's top edge where it meets the empty ground on a phone
    if (A) {
      const [, y, , h] = rect(A);
      if (y > 0) {
        const g = ctx.createLinearGradient(0, y, 0, y + h * 0.3);
        g.addColorStop(0, '#140c08');
        g.addColorStop(1, 'rgba(20,12,8,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y - 1, canvas.width, h * 0.3 + 1);
      }
    }
    const beat = progress < 0.3 ? 0 : progress < 0.72 ? 1 : 2;
    beats.forEach((el, i) => el.classList.toggle('on', i === beat));
  }

  function onScroll() {
    const r = sec.getBoundingClientRect();
    const run = r.height - innerHeight;
    progress = Math.min(1, Math.max(0, -r.top / run));
    draw();
  }

  let started = false;
  function start() {
    if (started) return;
    started = true;
    sec.classList.toggle('is-still', reduce);
    // the first frame (or last, when still) first, then the rest in order
    const first = reduce ? N - 1 : 0;
    load(first).then(() => {
      size();
      Promise.all([...Array(N).keys()].filter((i) => i !== first).map(load)).then(() => { shown = -1; draw(); });
    });
    addEventListener('resize', size);
    if (!reduce) {
      let raf = 0;
      addEventListener('scroll', () => {
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; onScroll(); });
      }, { passive: true });
      onScroll();
    }
  }

  const io = new IntersectionObserver((e) => {
    if (e.some((x) => x.isIntersecting)) { io.disconnect(); start(); }
  }, { rootMargin: '100% 0px' });
  io.observe(sec);
})();
