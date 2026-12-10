// RIKOS: the rotisserie chicken that turns 360°. 16 painted frames (pollo360/pollo-01..16),
// drawn on a canvas with neighbouring frames crossfaded so the turn reads smooth.
// Drag (mouse or finger) or arrow keys to turn it; it turns slowly by itself until touched.
(() => {
  const box = document.querySelector('[data-pollo360]');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const hint = box.querySelector('.p360-hint');
  const N = 16;
  const force = new URLSearchParams(location.search).has('motion');
  const reduce = !force && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames = new Array(N);
  let pos = 0;          // in frames, 0..N
  let vel = 0;          // frames per ms, after a drag
  let auto = !reduce;   // slow turn until the visitor takes over
  let dragging = false, lastX = 0, lastT = 0, visible = false, raf = 0, prev = 0;

  const load = (i) => new Promise((ok) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { frames[i] = im; ok(); };
    im.onerror = ok;
    im.src = `pollo360/pollo-${String(i + 1).padStart(2, '0')}.webp`;
  });

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    draw();
  }

  function draw() {
    const f = ((pos % N) + N) % N;
    const a = Math.floor(f) % N, b = (a + 1) % N, t = f - Math.floor(f);
    const w = canvas.width, h = canvas.height;
    ctx.globalAlpha = 1;
    if (frames[a]) ctx.drawImage(frames[a], 0, 0, w, h);
    if (t > 0.001 && frames[b]) { ctx.globalAlpha = t; ctx.drawImage(frames[b], 0, 0, w, h); }
    ctx.globalAlpha = 1;
    const deg = Math.round(f * (360 / N));
    canvas.setAttribute('aria-valuenow', String(deg));
    canvas.setAttribute('aria-valuetext', `${deg} grados`);
  }

  function tick(now) {
    raf = 0;
    const dt = prev ? Math.min(now - prev, 50) : 16;
    prev = now;
    if (!dragging) {
      if (Math.abs(vel) > 0.00005) { pos += vel * dt; vel *= Math.pow(0.94, dt / 16); }
      else if (auto) pos += dt * 0.0016;  // about one turn every 10 s
    }
    draw();
    if (visible && (auto || dragging || Math.abs(vel) > 0.00005)) raf = requestAnimationFrame(tick);
    else prev = 0;
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

  function takeOver() {
    auto = false;
    if (hint) hint.classList.add('is-gone');
  }

  // dragging the width of the canvas turns the chicken once
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (dragging) return;
    dragging = true; takeOver();
    vel = 0; lastX = e.clientX; lastT = e.timeStamp;
    canvas.setPointerCapture(e.pointerId);
    box.classList.add('is-dragging');
    run();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const per = N / canvas.getBoundingClientRect().width;
    pos -= dx * per;
    const dt = Math.max(e.timeStamp - lastT, 1);
    vel = (-dx * per) / dt;
    lastX = e.clientX; lastT = e.timeStamp;
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    box.classList.remove('is-dragging');
    if (reduce) vel = 0;
    run();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    takeOver(); vel = 0;
    pos = Math.round(pos) + step;
    draw();
  });

  let started = false;
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((x) => x.isIntersecting);
    if (visible && !started) {
      started = true;
      load(0).then(() => {
        size();
        Promise.all([...Array(N).keys()].slice(1).map(load)).then(() => { draw(); run(); });
      });
      addEventListener('resize', size);
    }
    if (visible) run();
  }, { rootMargin: '200px 0px' });
  io.observe(box);
})();
