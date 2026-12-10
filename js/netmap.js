// NovaLink — mappa della rete disegnata in tempo reale (nitida a qualsiasi risoluzione)
(() => {
  const maps = [...document.querySelectorAll('canvas.netmap')];
  if (!maps.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HUB = 'Milano';
  const LABELS = ['Milano', 'Parigi', 'Berlino', 'Madrid', 'Roma', 'Amsterdam', 'Vienna', 'Lisbona'];

  fetch(maps[0].dataset.src || 'assets/europe-dots.json').then(r => r.json()).then(data => {
    // un valore "casuale" stabile per ogni punto: la mappa è sempre uguale
    const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const cities = Object.entries(data.cities);
    const hub = data.cities[HUB];
    // densità di stazioni: i punti vicini alle città si accendono di più
    const heat = data.dots.map(([x, y], i) => {
      let h = 0;
      for (const [, [cx, cy]] of cities) { const d = Math.hypot(x - cx, y - cy); h += Math.exp(-(d * d) / 900); }
      return Math.min(1, h);
    });

    maps.forEach(cv => {
      const ctx = cv.getContext('2d');
      const mini = cv.classList.contains('mini');
      const focus = (cv.dataset.focus || '0.42,0.58').split(',').map(Number);  // punto della mappa da tenere al centro
      let W, H, s, ox, oy, raf = 0, visible = false, t0 = performance.now();

      const fit = () => {
        const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
        W = r.width; H = r.height;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        s = Math.max(W / data.w, H / data.h) * (+cv.dataset.zoom || 1);
        ox = W / 2 - focus[0] * data.w * s; oy = H / 2 - focus[1] * data.h * s;
        ox = Math.min(0, Math.max(W - data.w * s, ox)); oy = Math.min(0, Math.max(H - data.h * s, oy));
      };
      const P = ([x, y]) => [ox + x * s, oy + y * s];

      const arc = (a, b) => {  // curva tra due città, piegata verso l'alto
        const [x1, y1] = P(a), [x2, y2] = P(b);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, d = Math.hypot(x2 - x1, y2 - y1);
        return [x1, y1, mx, my - d * .28, x2, y2];
      };
      const q = (t, a, c, b) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

      const draw = now => {
        const t = (now - t0) / 1000;
        ctx.clearRect(0, 0, W, H);
        const r = Math.max(1, s * data.step * .17);

        // terraferma a puntini
        data.dots.forEach((p, i) => {
          const [x, y] = P(p);
          if (x < -4 || y < -4 || x > W + 4 || y > H + 4) return;
          const h = heat[i], tw = reduce ? 0 : Math.sin(t * 1.3 + rnd(i) * 6.28) * .5 + .5;
          const lit = h > .35 && rnd(i, 2) < h * .45;
          if (lit) {
            ctx.fillStyle = `rgba(110, 235, 140, ${.45 + .45 * tw * rnd(i, 3)})`;
            ctx.beginPath(); ctx.arc(x, y, r * 1.05, 0, 6.283); ctx.fill();
          } else {
            ctx.fillStyle = `rgba(160, 205, 182, ${(mini ? .34 : .26) + h * .2})`;
            ctx.beginPath(); ctx.arc(x, y, r * .8, 0, 6.283); ctx.fill();
          }
        });

        if (!mini) {
          // collegamenti dall'hub, con un impulso di luce che corre
          cities.forEach(([name, c], k) => {
            if (name === HUB || !LABELS.includes(name)) return;
            const [x1, y1, cx, cy, x2, y2] = arc(hub, c);
            const g = ctx.createLinearGradient(x1, y1, x2, y2);
            g.addColorStop(0, 'rgba(75, 210, 106, .30)'); g.addColorStop(1, 'rgba(75, 210, 106, .08)');
            ctx.strokeStyle = g; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
            if (!reduce) {
              const u = ((t * .22 + rnd(k, 5)) % 1);
              const px = q(u, x1, cx, x2), py = q(u, y1, cy, y2);
              const gl = ctx.createRadialGradient(px, py, 0, px, py, 7);
              gl.addColorStop(0, 'rgba(180, 255, 195, .95)'); gl.addColorStop(1, 'rgba(75, 210, 106, 0)');
              ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, 7, 0, 6.283); ctx.fill();
            }
          });
        }

        // città
        cities.forEach(([name, c], k) => {
          const [x, y] = P(c), isHub = name === HUB, R = isHub ? 5 : 3;
          const ph = reduce ? .4 : ((t * .6 + rnd(k, 7)) % 1);
          ctx.strokeStyle = `rgba(75, 210, 106, ${(1 - ph) * (isHub ? .7 : .45)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(x, y, R + ph * (isHub ? 26 : 14), 0, 6.283); ctx.stroke();
          const gl = ctx.createRadialGradient(x, y, 0, x, y, R * 4);
          gl.addColorStop(0, 'rgba(120, 245, 150, .55)'); gl.addColorStop(1, 'rgba(75, 210, 106, 0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, R * 4, 0, 6.283); ctx.fill();
          ctx.fillStyle = isHub ? '#eafff0' : '#9df5b3'; ctx.beginPath(); ctx.arc(x, y, R * .7, 0, 6.283); ctx.fill();
          if (!mini && LABELS.includes(name) && W > 520) {
            ctx.font = `500 ${isHub ? 12 : 11}px "JetBrains Mono", monospace`;
            ctx.fillStyle = isHub ? 'rgba(234, 255, 240, .95)' : 'rgba(200, 225, 210, .7)';
            ctx.fillText(name.toUpperCase(), x + 10, y - 8);
          }
        });

        if (visible && !reduce) raf = requestAnimationFrame(draw);
      };

      const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
      fit(); start();
      new ResizeObserver(() => { fit(); start(); }).observe(cv);
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else cancelAnimationFrame(raf); }).observe(cv);
    });
  });
})();
