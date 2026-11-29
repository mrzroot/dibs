// Section motion for dibs (.pitch, the hero already has its own canvases): an agent's rewrite pass sweeps a file; lines you typed (hover marks them) bounce its revert; a click sends a forced overwrite.
(() => {
  const hero = document.querySelector('.pitch');
  if (!hero) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  hero.style.position = 'relative';
  hero.style.isolation = 'isolate';
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0.5, y: 0.5, inside: false };
  let w = 0, h = 0, raf = 0, visible = true, t = 0;
  const color = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // --- subject-specific state and drawing ---
  // rows of a file; "mine" = typed by you (at most 4, oldest released); flash = agent rewrote it; hit = agent's revert bounced
  const rows = Array.from({ length: 10 }, (_, i) => ({ len: 0.3 + Math.random() * 0.7, indent: (i % 3) * 0.08, mine: i === 2 || i === 6, flash: 0, hit: 0 }));
  const mine = [2, 6];
  let scan = -2, speed = 0.035, last = -1;

  function claim(i) {
    if (rows[i].mine) return;
    rows[i].mine = true; mine.push(i);
    if (mine.length > 4) rows[mine.shift()].mine = false;
  }

  function draw() {
    const you = color('--you-text', '#8a5c0c'), ai = color('--ai-hi-text', '#4b3bb8'), stamp = color('--stamp', '#d42a12'), ink = color('--on-seam2', '#3a4363');
    ctx.clearRect(0, 0, w, h);
    const rtl = document.documentElement.dir === 'rtl';
    const W = Math.min(300, w * 0.34), x0 = rtl ? 20 : w - W - 20, lh = 20, y0 = Math.max(12, (h - rows.length * lh) / 2);
    if (pointer.inside) {
      const px = pointer.x * w, r = Math.floor((pointer.y * h - y0) / lh);
      if (px > x0 && px < x0 + W && r >= 0 && r < rows.length) claim(r); // hovering a line = you typed it
    }
    scan += speed;
    if (scan > rows.length + 6) { scan = -2; speed = 0.035; last = -1; }
    const cur = Math.floor(scan);
    if (cur !== last && cur >= 0 && cur < rows.length) {
      last = cur;
      const r = rows[cur];
      if (r.mine) r.hit = 45; else { r.len = 0.3 + Math.random() * 0.7; r.flash = 30; }
    }
    rows.forEach((r, i) => {
      if (r.flash > 0) r.flash -= 1;
      if (r.hit > 0) r.hit -= 1;
      const y = y0 + i * lh, bw = (W - 18) * r.len * (1 - r.indent), off = 14 + W * r.indent;
      const bx = rtl ? x0 + W - off - bw : x0 + off;
      // gutter: "+" mark for your lines
      ctx.globalAlpha = r.mine ? 0.5 : 0.15; ctx.fillStyle = r.mine ? you : ink;
      ctx.fillRect(rtl ? x0 + W - 4 : x0, y + 4, 3, lh - 8);
      ctx.globalAlpha = r.mine ? 0.34 : r.flash ? 0.15 + r.flash / 100 : 0.14;
      ctx.fillStyle = r.mine ? you : r.flash ? ai : ink;
      ctx.fillRect(bx, y + 7, bw, 6);
      if (r.hit) {
        // the agent's revert of your line slides in and bounces back out; your line stays
        const k = r.hit / 45, push = Math.sin(k * Math.PI) * 18 * (rtl ? 1 : -1);
        ctx.globalAlpha = 0.4 * k; ctx.fillStyle = stamp;
        ctx.fillRect(bx + push, y + 3, bw * 0.9, 3);
        ctx.strokeStyle = stamp; ctx.lineWidth = 1.5; ctx.strokeRect(x0 + 6, y + 1, W - 12, lh - 2);
      }
    });
    // the agent's rewrite cursor
    if (scan >= 0 && scan < rows.length) {
      ctx.globalAlpha = 0.4; ctx.fillStyle = ai;
      ctx.fillRect(x0, y0 + scan * lh, W, 1.5);
    }
    ctx.globalAlpha = 1;
  }

  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    t++; draw();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };

  hero.addEventListener('pointermove', e => {
    const b = hero.getBoundingClientRect();
    pointer.x = (e.clientX - b.left) / b.width; pointer.y = (e.clientY - b.top) / b.height; pointer.inside = true;
  });
  hero.addEventListener('pointerleave', () => { pointer.inside = false; });
  hero.addEventListener('pointerdown', () => {
    scan = 0; speed = 0.16; last = -1; // forced overwrite: a fast full-file rewrite
    if (reduced.matches) { rows.forEach(r => { if (r.mine) r.hit = 22; }); draw(); }
  });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(hero);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { draw(); start(); });
  resize(); start();
})();
