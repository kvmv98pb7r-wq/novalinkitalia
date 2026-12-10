// NovaLink — anteprime per Campagna e Pagamento: index.html?stile=cinema oppure ?stile=grafica
(() => {
  // lo stile grafico è quello scelto: è il predefinito (?stile=cinema resta solo come anteprima)
  const mode = new URLSearchParams(location.search).get('stile') || 'grafica';
  if (mode !== 'cinema' && mode !== 'grafica') return;
  const camp = document.querySelector('[data-sec="campaign"]'), pay = document.querySelector('[data-sec="pay"]');
  if (!camp || !pay) return;
  document.body.classList.add('stile-' + mode);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ARR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const campHead = camp.querySelector('.sec-row').outerHTML, payHead = pay.querySelector('.sec-row').outerHTML;

  // ---------------------------------------------------------------- CINEMA
  if (mode === 'cinema') {
    // la campagna come uno spot: inquadrature con movimento di camera, colore trattato, titoli da spot
    const SHOTS = [
      { v: 'assets/cine/duomo.mp4', d: 4400, k: 'push', o: '58% 55%', l: ['Milano.', 'Ore 21.'] },
      { v: 'assets/cine/club.mp4', d: 5600, k: 'none', o: '40% 50%', l: ['La serata è appena', 'iniziata.'] },
      { v: 'assets/cine/stazione.mp4', d: 4200, k: 'pull', o: '45% 58%', l: ['Prendi il power bank.', 'E resti.'] },
      { end: true, d: 4200 },
    ];
    camp.innerHTML = `<div class="wrap">${campHead}</div>
      <div class="cine-wrap"><figure class="cine" data-cine aria-label="Spot NovaLink">
        ${SHOTS.map((s, n) => s.end
          ? `<div class="shot end" data-n="${n}"><div class="end-card"><span class="logo-end">Nova<b>Link</b></span><span class="end-sub">Sempre connesso.</span></div></div>`
          : `<div class="shot" data-n="${n}" data-k="${s.k}" style="--o:${s.o}">${s.v ? `<video src="${s.v}" muted playsinline preload="auto" data-t="0"></video>` : `<img src="${s.i}" alt="">`}<div class="super">${s.l.map(x => `<span>${x}</span>`).join('')}</div></div>`).join('')}
        <div class="grade" aria-hidden="true"></div><div class="grain" aria-hidden="true"></div>
        <div class="cine-ui" aria-hidden="true"><span class="kick">NovaLink · Campagna 2026</span><span class="tc" data-tc>00:00</span></div>
        <div class="cine-bar" aria-hidden="true">${SHOTS.map(() => '<i><b></b></i>').join('')}</div>
      </figure></div>
      <div class="wrap cine-cap"><h2 class="h2">Ovunque ti porti<em>la vita.</em></h2><p class="lead">Dalla cena raffinata alle notti più lunghe — NovaLink è sempre connesso.</p></div>`;
    const cine = camp.querySelector('[data-cine]'), shots = [...cine.querySelectorAll('.shot')], bars = [...cine.querySelectorAll('.cine-bar i')], tc = cine.querySelector('[data-tc]');
    const DUR = 3600; let cur = -1, t0 = 0, total = 0;
    const show = n => {
      shots.forEach((s, k) => { s.classList.toggle('on', k === n); });
      const s = shots[n], v = s.querySelector('video');
      if (v) { const seek = () => { try { v.currentTime = +v.dataset.t || 0; } catch (e) {} v.play().catch(() => {}); }; if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, { once: true }); }
      s.classList.remove('run'); void s.offsetWidth; s.classList.add('run');
      bars.forEach((b, k) => b.classList.toggle('done', k < n));
      cur = n; t0 = performance.now();
    };
    let seen = false;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && cur < 0) show(0); }, { threshold: .35 }).observe(cine);
    const loop = now => {
      if (seen && cur >= 0 && !reduce) {
        const el = now - t0, d = SHOTS[cur].d || DUR;
        bars[cur].querySelector('b').style.width = Math.min(100, el / d * 100) + '%';
        total += 16; const sec = Math.floor((SHOTS.slice(0, cur).reduce((a, x) => a + (x.d || DUR), 0) + el) / 1000); tc.textContent = `00:${String(sec).padStart(2, '0')}`;
        if (el > d) { bars[cur].querySelector('b').style.width = '0%'; show((cur + 1) % shots.length); }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    if (reduce) show(0);

    // pagamento: ripresa di prodotto con lo stesso trattamento
    const copy = pay.querySelector('.pay-copy').outerHTML;
    pay.innerHTML = `<div class="wrap">${payHead}<div class="pay-feature">${copy}
      <figure class="cine prod"><div class="shot on run" data-k="push" style="--o:30% 55%"><video src="assets/cine/terminale.mp4" muted loop playsinline autoplay preload="auto"></video>
        <div class="super"><span>Un tocco.</span><span>Nessuna app.</span></div></div><div class="grade" aria-hidden="true"></div><div class="grain" aria-hidden="true"></div>
        <div class="cine-ui" aria-hidden="true"><span class="kick">Powered by Stripe</span></div></figure></div></div>`;
  }

  // video con un tratto preciso (data-t → data-e) e rallentati (data-r): ripetono solo quel tratto
  document.querySelectorAll('video[data-e]').forEach(v => {
    const st = +v.dataset.t || 0, en = +v.dataset.e, r = +v.dataset.r || 1;
    const prep = () => { v.playbackRate = r; };
    v.addEventListener('loadedmetadata', prep); v.addEventListener('play', prep); prep();
    v.addEventListener('timeupdate', () => { if (v.currentTime >= en) { v.currentTime = st; v.play().catch(() => {}); } });
  });

  // ---------------------------------------------------------------- GRAFICA
  if (mode === 'grafica') {
    // pagamento: animazione disegnata — il telefono si avvicina, onde contactless, "Pagato", il power bank si illumina
    const logo = (document.querySelector('.logo svg') || {}).outerHTML || '';
    const ico = {
      shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4.5 6v5.6c0 4.6 3.1 8.3 7.5 9.4 4.4-1.1 7.5-4.8 7.5-9.4V6L12 3Z"/><path d="m8.8 12.2 2.2 2.2 4.3-4.6"/></svg>',
      lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5"/><path d="M12 14.2v2.4"/></svg>',
      clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3 1.9"/></svg>',
    };
    const nfc = '<path d="M-9 -7a11 11 0 0 1 0 14"/><path d="M-1 -13a20 20 0 0 1 0 26"/><path d="M7 -19a29 29 0 0 1 0 38"/>';
    pay.innerHTML = `<div class="wrap">${payHead}<div class="pp">
      <div class="pp-copy">
        <h2 class="h2 rv">Paga in un tocco.<em>Powered by <span class="stripe-word">Stripe</span>.</em></h2>
        <p class="lead rv">Avvicini la carta o il telefono e il noleggio parte: nessuna app, nessuna registrazione. Paghi solo quando lo restituisci.</p>
        <div class="sb1 rv"><span class="sb1-sign"><svg class="pp-s-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5"/></svg>Pagamenti protetti da <svg class="pp-s-word" viewBox="54 36 360.02 149.84" role="img" aria-label="Stripe" fill="currentColor" fill-rule="evenodd"><path d="M414,113.4c0-25.6-12.4-45.8-36.1-45.8c-23.8,0-38.2,20.2-38.2,45.6c0,30.1,17,45.3,41.4,45.3 c11.9,0,20.9-2.7,27.7-6.5v-20c-6.8,3.4-14.6,5.5-24.5,5.5c-9.7,0-18.3-3.4-19.4-15.2h48.9C413.8,121,414,115.8,414,113.4z M364.6,103.9c0-11.3,6.9-16,13.2-16c6.1,0,12.6,4.7,12.6,16H364.6z"></path> <path d="M301.1,67.6c-9.8,0-16.1,4.6-19.6,7.8l-1.3-6.2h-22v116.6l25-5.3l0.1-28.3c3.6,2.6,8.9,6.3,17.7,6.3 c17.9,0,34.2-14.4,34.2-46.1C335.1,83.4,318.6,67.6,301.1,67.6z M295.1,136.5c-5.9,0-9.4-2.1-11.8-4.7l-0.1-37.1 c2.6-2.9,6.2-4.9,11.9-4.9c9.1,0,15.4,10.2,15.4,23.3C310.5,126.5,304.3,136.5,295.1,136.5z"></path> <polygon points="223.8,61.7 248.9,56.3 248.9,36 223.8,41.3 "></polygon> <rect x="223.8" y="69.3" width="25.1" height="87.5"></rect> <path d="M196.9,76.7l-1.6-7.4h-21.6v87.5h25V97.5c5.9-7.7,15.9-6.3,19-5.2v-23C214.5,68.1,202.8,65.9,196.9,76.7z"></path> <path d="M146.9,47.6l-24.4,5.2l-0.1,80.1c0,14.8,11.1,25.7,25.9,25.7c8.2,0,14.2-1.5,17.5-3.3V135 c-3.2,1.3-19,5.9-19-8.9V90.6h19V69.3h-19L146.9,47.6z"></path> <path d="M79.3,94.7c0-3.9,3.2-5.4,8.5-5.4c7.6,0,17.2,2.3,24.8,6.4V72.2c-8.3-3.3-16.5-4.6-24.8-4.6 C67.5,67.6,54,78.2,54,95.9c0,27.6,38,23.2,38,35.1c0,4.6-4,6.1-9.6,6.1c-8.3,0-18.9-3.4-27.3-8v23.8c9.3,4,18.7,5.7,27.3,5.7 c20.8,0,35.1-10.3,35.1-28.2C117.4,100.6,79.3,105.9,79.3,94.7z"></path></svg></span><i aria-hidden="true"></i><ul class="pp-ways" aria-label="Metodi di pagamento"><li title="Apple Pay"><svg viewBox="0 0 24 24" role="img" aria-label="Apple Pay"><path d="M2.15 4.318a42.16 42.16 0 0 0-.454.003c-.15.005-.303.013-.452.04a1.44 1.44 0 0 0-1.06.772c-.07.138-.114.278-.14.43-.028.148-.037.3-.04.45A10.2 10.2 0 0 0 0 6.222v11.557c0 .07.002.138.003.207.004.15.013.303.04.452.027.15.072.291.142.429a1.436 1.436 0 0 0 .63.63c.138.07.278.115.43.142.148.027.3.036.45.04l.208.003h20.194l.207-.003c.15-.004.303-.013.452-.04.15-.027.291-.071.428-.141a1.432 1.432 0 0 0 .631-.631c.07-.138.115-.278.141-.43.027-.148.036-.3.04-.45.002-.07.003-.138.003-.208l.001-.246V6.221c0-.07-.002-.138-.004-.207a2.995 2.995 0 0 0-.04-.452 1.446 1.446 0 0 0-1.2-1.201 3.022 3.022 0 0 0-.452-.04 10.448 10.448 0 0 0-.453-.003zm0 .512h19.942c.066 0 .131.002.197.003.115.004.25.01.375.032.109.02.2.05.287.094a.927.927 0 0 1 .407.407.997.997 0 0 1 .094.288c.022.123.028.258.031.374.002.065.003.13.003.197v11.552c0 .065 0 .13-.003.196-.003.115-.009.25-.032.375a.927.927 0 0 1-.5.693 1.002 1.002 0 0 1-.286.094 2.598 2.598 0 0 1-.373.032l-.2.003H1.906c-.066 0-.133-.002-.196-.003a2.61 2.61 0 0 1-.375-.032c-.109-.02-.2-.05-.288-.094a.918.918 0 0 1-.406-.407 1.006 1.006 0 0 1-.094-.288 2.531 2.531 0 0 1-.032-.373 9.588 9.588 0 0 1-.002-.197V6.224c0-.065 0-.131.002-.197.004-.114.01-.248.032-.375.02-.108.05-.199.094-.287a.925.925 0 0 1 .407-.406 1.03 1.03 0 0 1 .287-.094c.125-.022.26-.029.375-.032.065-.002.131-.002.196-.003zm4.71 3.7c-.3.016-.668.199-.88.456-.191.22-.36.58-.316.918.338.03.675-.169.888-.418.205-.258.345-.603.308-.955zm2.207.42v5.493h.852v-1.877h1.18c1.078 0 1.835-.739 1.835-1.812 0-1.07-.742-1.805-1.808-1.805zm.852.719h.982c.739 0 1.161.396 1.161 1.089 0 .692-.422 1.092-1.164 1.092h-.979zm-3.154.3c-.45.01-.83.28-1.05.28-.235 0-.593-.264-.981-.257a1.446 1.446 0 0 0-1.23.747c-.527.908-.139 2.255.374 2.995.249.366.549.769.944.754.373-.014.52-.242.973-.242.454 0 .586.242.98.235.41-.007.667-.366.915-.733.286-.417.403-.82.41-.841-.007-.008-.79-.308-.797-1.209-.008-.754.615-1.113.644-1.135-.352-.52-.9-.578-1.09-.593a1.123 1.123 0 0 0-.092-.002zm8.204.397c-.99 0-1.606.533-1.652 1.256h.777c.072-.358.369-.586.845-.586.502 0 .803.266.803.711v.309l-1.097.064c-.951.054-1.488.484-1.488 1.184 0 .72.548 1.207 1.332 1.207.526 0 1.032-.281 1.264-.727h.019v.659h.788v-2.76c0-.803-.62-1.317-1.591-1.317zm1.94.072l1.446 4.009c0 .003-.073.24-.073.247-.125.41-.33.571-.711.571-.069 0-.206 0-.267-.015v.666c.06.011.267.019.335.019.83 0 1.226-.312 1.568-1.283l1.5-4.214h-.868l-1.012 3.259h-.015l-1.013-3.26zm-1.167 2.189v.316c0 .521-.45.917-1.024.917-.442 0-.731-.228-.731-.579 0-.342.278-.56.769-.593z"/></svg></li><li title="Google Pay"><svg viewBox="0 0 24 24" role="img" aria-label="Google Pay"><path d="M3.963 7.235A3.963 3.963 0 00.422 9.419a3.963 3.963 0 000 3.559 3.963 3.963 0 003.541 2.184c1.07 0 1.97-.352 2.627-.957.748-.69 1.18-1.71 1.18-2.916a4.722 4.722 0 00-.07-.806H3.964v1.526h2.14a1.835 1.835 0 01-.79 1.205c-.356.241-.814.379-1.35.379-1.034 0-1.911-.697-2.225-1.636a2.375 2.375 0 010-1.517c.314-.94 1.191-1.636 2.225-1.636a2.152 2.152 0 011.52.594l1.132-1.13a3.808 3.808 0 00-2.652-1.033zm6.501.55v6.9h.886V11.89h1.465c.603 0 1.11-.196 1.522-.588a1.911 1.911 0 00.635-1.464 1.92 1.92 0 00-.635-1.456 2.125 2.125 0 00-1.522-.598zm2.427.85a1.156 1.156 0 01.823.365 1.176 1.176 0 010 1.686 1.171 1.171 0 01-.877.357H11.35V8.635h1.487a1.156 1.156 0 01.054 0zm4.124 1.175c-.842 0-1.477.308-1.907.925l.781.491c.288-.417.68-.626 1.175-.626a1.255 1.255 0 01.856.323 1.009 1.009 0 01.366.785v.202c-.34-.193-.774-.289-1.3-.289-.617 0-1.11.145-1.479.434-.37.288-.554.677-.554 1.165a1.476 1.476 0 00.525 1.156c.35.308.785.463 1.305.463.61 0 1.098-.27 1.465-.81h.038v.655h.848v-2.909c0-.61-.19-1.09-.568-1.44-.38-.35-.896-.525-1.551-.525zm2.263.154l1.946 4.422-1.098 2.38h.915L24 9.963h-.965l-1.368 3.391h-.02l-1.406-3.39zm-2.146 2.368c.494 0 .88.11 1.156.33 0 .372-.147.696-.44.973a1.413 1.413 0 01-.997.414 1.081 1.081 0 01-.69-.232.708.708 0 01-.293-.578c0-.257.12-.47.363-.647.24-.173.54-.26.9-.26Z"/></svg></li><li title="Visa"><svg viewBox="0 0 24 24" role="img" aria-label="Visa"><path d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"/></svg></li><li title="Mastercard"><svg viewBox="0 0 24 24" role="img" aria-label="Mastercard"><path d="M11.343 18.031c.058.049.12.098.181.146-1.177.783-2.59 1.238-4.107 1.238C3.32 19.416 0 16.096 0 12c0-4.095 3.32-7.416 7.416-7.416 1.518 0 2.931.456 4.105 1.238-.06.051-.12.098-.165.15C9.6 7.489 8.595 9.688 8.595 12c0 2.311 1.001 4.51 2.748 6.031zm5.241-13.447c-1.52 0-2.931.456-4.105 1.238.06.051.12.098.165.15C14.4 7.489 15.405 9.688 15.405 12c0 2.31-1.001 4.507-2.748 6.031-.058.049-.12.098-.181.146 1.177.783 2.588 1.238 4.107 1.238C20.68 19.416 24 16.096 24 12c0-4.094-3.32-7.416-7.416-7.416zM12 6.174c-.096.075-.189.15-.28.231C10.156 7.764 9.169 9.765 9.169 12c0 2.236.987 4.236 2.551 5.595.09.08.185.158.28.232.096-.074.189-.152.28-.232 1.563-1.359 2.551-3.359 2.551-5.595 0-2.235-.987-4.236-2.551-5.595-.09-.08-.184-.156-.28-.231z"/></svg></li></ul></div>
        
      </div>
      <figure class="pp-stage rv" style="--d:.1s" aria-label="Animazione: avvicini il telefono, il pagamento passa e il power bank si sblocca">
        <svg viewBox="40 58 600 486" role="img">
          <defs>
            <pattern id="pp-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" fill="rgba(255,255,255,.07)"/></pattern>
            <radialGradient id="pp-violet"><stop offset="0" stop-color="rgba(99,91,255,.38)"/><stop offset="1" stop-color="rgba(99,91,255,0)"/></radialGradient>
            <radialGradient id="pp-floor"><stop offset="0" stop-color="rgba(var(--g-rgb),.22)"/><stop offset="1" stop-color="rgba(var(--g-rgb),0)"/></radialGradient>
            <linearGradient id="pp-shell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef0eb"/><stop offset=".55" stop-color="#d2d7cf"/><stop offset="1" stop-color="#b3b9b0"/></linearGradient>
            <linearGradient id="pp-screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c131a"/><stop offset="1" stop-color="#050a0e"/></linearGradient>
            <linearGradient id="pp-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a73ff"/><stop offset="1" stop-color="#3b33c9"/></linearGradient>
            <linearGradient id="pp-trail" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="rgba(var(--g-rgb),0)"/><stop offset="1" stop-color="rgba(var(--g-rgb),.6)"/></linearGradient>
            <filter id="pp-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <rect width="640" height="560" fill="url(#pp-dots)"/>
          <ellipse cx="250" cy="528" rx="220" ry="20" fill="url(#pp-floor)"/>
          <path class="pp-comet c1" pathLength="1" d="M530 146 L530 88"/>
          <path class="pp-comet c2" pathLength="1" d="M408 64 C 366 64 334 62 326 80"/>

          <circle cx="530" cy="268" r="170" class="pp-violet"/>
          <circle cx="250" cy="250" r="230" class="pp-burst"/>
          <g class="pp-station">
            <rect x="110" y="80" width="280" height="420" rx="30" fill="url(#pp-shell)"/>
            <rect x="110.75" y="80.75" width="278.5" height="418.5" rx="29.5" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1.5"/>
            <rect x="130" y="100" width="240" height="170" rx="14" fill="url(#pp-screen)"/>
            <rect x="130" y="278" width="240" height="3" rx="1.5" class="pp-strip"/>
            <g class="pp-sA">
              <text x="250" y="132" text-anchor="middle" class="pp-brand">Nova<tspan class="g">Link</tspan></text>
              <g class="pp-nfc" transform="translate(250 180)">${nfc}</g>
              <text x="250" y="232" text-anchor="middle" class="pp-t1">Avvicina la carta</text>
              <text x="250" y="252" text-anchor="middle" class="pp-t0">o il telefono</text>
            </g>
            <g class="pp-sC"><circle cx="250" cy="168" r="30" class="pp-ok" filter="url(#pp-glow)"/><path d="m236 168 9.5 9.5 19-20" class="pp-tick" pathLength="1"/><text x="250" y="228" text-anchor="middle" class="pp-t2">Pagato</text><text x="250" y="250" text-anchor="middle" class="pp-t0">Ritira il power bank</text></g>
            ${[0, 1, 2, 3].map(k => `<g transform="translate(0 ${300 + k * 48})"><rect x="140" y="0" width="220" height="32" rx="16" class="pp-slot"/><circle cx="160" cy="16" r="4" class="pp-led${k === 1 ? ' go' : ''}"/></g>`).join('')}
            <g class="pp-bank"><rect x="140" y="348" width="220" height="32" rx="16" fill="url(#pp-trail)" class="pp-trailr"/><rect x="140" y="348" width="220" height="32" rx="16" class="pp-bankr"/><text x="262" y="369" text-anchor="middle" class="pp-bankt">NovaLink</text></g>
          </g>

          <g class="pp-waves"><path d="M462 236a30 30 0 0 0 0 52"/><path d="M447 222a48 48 0 0 0 0 80"/><path d="M432 208a66 66 0 0 0 0 108"/></g>

          <g class="pp-phone">
            <rect width="120" height="236" rx="24" fill="#0a0f14"/>
            <rect x=".75" y=".75" width="118.5" height="234.5" rx="23.5" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
            <rect x="7" y="7" width="106" height="222" rx="18" fill="#0f171e"/>
            <rect x="43" y="14" width="34" height="9" rx="4.5" fill="#000"/>
            <g class="pp-pA">
              <rect x="14" y="50" width="92" height="58" rx="8" fill="url(#pp-card)"/>
              <rect x="22" y="62" width="14" height="10" rx="2" fill="rgba(255,255,255,.55)"/>
              <text x="22" y="98" class="pp-cardn">•••• 4821</text>
              <g transform="translate(60 158) scale(.62)" class="pp-pnfc">${nfc}</g>
              <text x="60" y="206" text-anchor="middle" class="pp-cardt">Tieni vicino al lettore</text>
            </g>
            <g class="pp-pC"><circle cx="60" cy="112" r="24" class="pp-ok"/><path d="m49 112 7.5 7.5 15-16" class="pp-tick2"/><text x="60" y="164" text-anchor="middle" class="pp-cardok">Fatto</text></g>
          </g>
        </svg>
      </figure></div></div>`;

    // la sezione dei locali è stata tolta: nello stile grafico la Campagna sparisce e le sezioni si rinumerano
    camp.remove();
    document.querySelectorAll('main .sec-row .idx').forEach((e, i) => { e.textContent = String(i + 1).padStart(2, '0'); });
  }
})();
