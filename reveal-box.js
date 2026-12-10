// RIKOS: Text Reveal Box. When a title or subtitle enters the screen, a red curtain sweeps
// left to right across it while the text rises from below (translateY(100%) -> 0), staggered.
// Titles: [data-box]. Subtitles: the paragraph right after a [data-box] title.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const titles = [...document.querySelectorAll('[data-box]')];
  const targets = [];
  titles.forEach((t) => {
    targets.push(t);
    const next = t.nextElementSibling;
    if (next && next.tagName === 'P') targets.push(next);
  });
  if (!targets.length) return;

  for (const el of targets) {
    const box = document.createElement('span');
    box.className = 'tr';
    const text = document.createElement('span');
    text.className = 'tr__text';
    while (el.firstChild) text.appendChild(el.firstChild);
    const curtain = document.createElement('span');
    curtain.className = 'tr__curtain';
    curtain.setAttribute('aria-hidden', 'true');
    box.append(text, curtain);
    el.appendChild(box);
  }

  const boxes = [...document.querySelectorAll('.tr')];
  if (reduce || !('IntersectionObserver' in window)) {
    boxes.forEach((b) => b.classList.add('is-done'));
    return;
  }

  const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const play = (box, delay) => {
    const text = box.querySelector('.tr__text');
    const curtain = box.querySelector('.tr__curtain');
    curtain.animate(
      [
        { transform: 'scaleX(0)', transformOrigin: 'left' },
        { transform: 'scaleX(1)', transformOrigin: 'left', offset: 0.48 },
        { transform: 'scaleX(1)', transformOrigin: 'right', offset: 0.52 },
        { transform: 'scaleX(0)', transformOrigin: 'right' }
      ],
      { duration: 900, delay, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'both' }
    );
    text.animate(
      [{ transform: 'translateY(100%)' }, { transform: 'translateY(0%)' }],
      { duration: 700, delay: delay + 380, easing: EASE, fill: 'both' }
    ).finished.then(() => box.classList.add('is-done'));
  };

  const io = new IntersectionObserver((entries) => {
    const hits = entries.filter((e) => e.isIntersecting).map((e) => e.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    hits.forEach((box, i) => { io.unobserve(box); play(box, i * 120); });
  }, { rootMargin: '0px 0px -10% 0px' });
  boxes.forEach((b) => io.observe(b));
})();
