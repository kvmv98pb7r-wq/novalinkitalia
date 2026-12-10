// NovaLink — comportamenti condivisi
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  // anteprima delle alternative di verde: index.html?verde=1…5
  const verde = +new URLSearchParams(location.search).get('verde');
  if (verde >= 1 && verde <= 5) root.classList.add('verde-' + verde);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // barra in alto: più solida quando si scorre
  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // menu su telefono
  const burger = document.querySelector('.burger');
  if (burger) {
    const toggle = open => {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
      document.querySelector('.drawer').toggleAttribute('inert', !open);
    };
    toggle(false);
    burger.addEventListener('click', () => toggle(!nav.classList.contains('open')));
    document.querySelectorAll('.drawer a').forEach(a => a.addEventListener('click', () => toggle(false)));
    addEventListener('keydown', e => e.key === 'Escape' && toggle(false));
  }

  // titolo principale diviso in lettere
  document.querySelectorAll('.hero .h1').forEach(h => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach(ch => {
          const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++);
          s.textContent = ch === ' ' ? '\u00a0' : ch; s.setAttribute('aria-hidden', 'true'); frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.tagName !== 'EM') walk(n);  // il sottotitolo sfumato resta intero
    });
    h.setAttribute('aria-label', h.textContent.trim().replace(/\s+/g, ' '));
    walk(h);
  });

  // luce che segue il mouse
  document.querySelectorAll('.feature, .step, .quote, .case, .about-card, .form, .calc-in, .calc-out').forEach(el => {
    el.classList.add('glow');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // comparsa morbida delle sezioni
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv, .map, .band').forEach(el => reduce ? el.classList.add('in') : io.observe(el));

  // i video girano solo quando si vedono (meno batteria, meno banda)
  const vio = new IntersectionObserver(entries => entries.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !reduce) { if (v.dataset.once != null && v.ended) return; v.play().catch(() => {}); } else v.pause();
  }), { threshold: .15 });
  document.querySelectorAll('video[data-auto]').forEach(v => vio.observe(v));

  // contatori che salgono
  const fmt = { format: n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') };  // 2.400 anche a 4 cifre
  const cio = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    if (reduce) { el.textContent = pre + fmt.format(end) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const tick = t => {
      const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
      el.textContent = pre + fmt.format(v) + suf;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach(el => cio.observe(el));

  // modulo partner: controllo campi e conferma
  document.querySelectorAll('[data-lead-form]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      form.querySelectorAll('input[required]').forEach(i => {
        const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)) || (i.type === 'tel' && i.value.replace(/\D/g, '').length < 8);
        i.setAttribute('aria-invalid', bad);
        if (bad && ok) { i.focus(); ok = false; }
      });
      if (!ok) return;
      // TODO collegare all'invio reale (CRM, email o endpoint del cliente)
      form.closest('.form').classList.add('sent');
    });
    form.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
  });

  // newsletter
  document.querySelectorAll('[data-news]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const i = f.querySelector('input');
    if (!/^\S+@\S+\.\S+$/.test(i.value)) { i.focus(); return; }
    f.innerHTML = '<p style="margin:0;color:var(--green)">Grazie! Sei iscritto.</p>';
  }));

  // schede della home che si alternano (stazione / mappa di Milano)
  const deck = document.querySelector('[data-deck]');
  if (deck) {
    const tabs = [...deck.querySelectorAll('[role="tab"]')], slides = [...deck.querySelectorAll('.slide')];
    const dur = () => +slides[cur].dataset.dur || 9000;  // la mappa resta più a lungo della stazione
    let cur = 0, elapsed = 0, last = performance.now(), hover = false, held = reduce, seen = false;
    const show = i => {
      cur = (i + slides.length) % slides.length; elapsed = 0;
      slides.forEach((s, k) => { const on = k === cur; s.classList.toggle('is-on', on); s.style.setProperty('--x', (k - cur) * 100 + '%'); s.toggleAttribute('inert', !on); s.setAttribute('aria-hidden', !on); });
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === cur); t.tabIndex = k === cur ? 0 : -1; });
      deck.dispatchEvent(new CustomEvent('deck:show', { detail: cur }));
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => show(k));
      t.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { show(cur + d); tabs[cur].focus(); e.preventDefault(); }
      });
    });
    // chi usa la mappa la sta guardando: la scheda resta ferma
    deck.addEventListener('deck:hold', () => { held = true; });
    deck.addEventListener('pointerenter', () => { hover = true; });
    deck.addEventListener('pointerleave', () => { hover = false; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(deck);
    // scorrimento col dito sulla scheda video
    let sx = null;
    deck.addEventListener('pointerdown', e => { sx = e.target.closest('.milan-map, a, button') ? null : e.clientX; });
    deck.addEventListener('pointerup', e => {
      if (sx == null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    });
    const loop = t => {
      const dt = Math.min(100, t - last); last = t;
      if (!held && !hover && seen && !document.hidden) { elapsed += dt; if (elapsed >= dur()) show(cur + 1); }
      tabs.forEach((tb, k) => tb.style.setProperty('--p', k !== cur ? 0 : held ? 1 : (elapsed / dur()).toFixed(4)));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    const want = +new URLSearchParams(location.search).get('scheda');  // es. index.html?scheda=2 apre la seconda scheda (la stazione)
    if (want > 1 && want <= slides.length) { show(want - 1); held = true; }
  }
  // mappa delle stazioni (home): si carica dove c'è
  if (document.querySelector('[data-milan-map]')) {
    const s = document.createElement('script'); s.src = 'js/milanmap.js?v=' + (document.body.dataset.mmV || ''); s.defer = true; document.body.append(s);
  }

  // area partner: stato della stazione
  if (document.querySelector('[data-dash]')) {
    const s = document.createElement('script'); s.src = 'js/area.js?v=' + (document.body.dataset.areaV || ''); s.defer = true; document.body.append(s);
  }

  // accedi: switch Clienti / Partner
  const auth = document.querySelector('[data-auth]');
  if (auth) {
    const tabs = [...auth.querySelectorAll('[role="tab"]')], panes = [...auth.querySelectorAll('[role="tabpanel"]')];
    const pick = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      panes.forEach((p, k) => { const on = k === i; p.classList.toggle('is-on', on); p.toggleAttribute('inert', !on); p.setAttribute('aria-hidden', !on); });
      auth.classList.toggle('partner', i === 1);
      history.replaceState(null, '', i === 1 ? '#partner' : location.pathname);
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => pick(k));
      t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { pick(k ? 0 : 1, true); e.preventDefault(); } });
    });
    if (location.hash === '#partner') pick(1);
    auth.querySelectorAll('[data-auth-form]').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      f.querySelectorAll('input[required]').forEach(i => {
        const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value));
        i.setAttribute('aria-invalid', bad);
        if (bad && ok) { i.focus(); ok = false; }
      });
      if (!ok) return;
      // TODO collegare al vero accesso (account clienti e partner di NovaLink)
      const msg = f.querySelector('.auth-msg');
      if (f.dataset.authForm === 'partner') { msg.textContent = 'Accesso in corso…'; setTimeout(() => { location.href = 'area-partner.html'; }, 600); }
      else msg.textContent = "L'area clienti sul sito arriva a breve. Intanto i tuoi noleggi sono nell'app NovaLink.";
    }));
    auth.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
  }

  // home: testimonianze una alla volta
  const voices = document.querySelector('[data-voices]');
  if (voices) {
    const items = [...voices.querySelectorAll('.voice')], dots = [...voices.querySelectorAll('.voice-nav button')];
    const DUR = 6500; let cur = 0, t = 0, last = performance.now(), hover = false;
    const go = i => {
      cur = (i + items.length) % items.length; t = 0;
      items.forEach((v, k) => v.classList.toggle('is-on', k === cur));
      dots.forEach((d, k) => { d.toggleAttribute('aria-current', k === cur); if (k === cur) d.setAttribute('aria-current', 'true'); d.style.setProperty('--p', k < cur ? 1 : 0); });
    };
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    voices.addEventListener('pointerenter', () => { hover = true; });
    voices.addEventListener('pointerleave', () => { hover = false; });
    const loop = now => {
      const dt = Math.min(100, now - last); last = now;
      if (!hover && !reduce && !document.hidden) { t += dt; if (t >= DUR) go(cur + 1); }
      dots[cur].style.setProperty('--p', reduce ? 1 : Math.min(1, t / DUR).toFixed(3));
      requestAnimationFrame(loop);
    };
    go(0); requestAnimationFrame(loop);
  }

  // home: tabellone delle stazioni di Milano (dati dalla mappa)
  const board = document.querySelector('[data-board]');
  if (board) {
    const rows = board.querySelector('.board-rows'), N = 8;
    const LABEL = { ok: 'Disponibile', low: 'Quasi esaurita', out: 'Esaurita' };
    const st = s => s.banks === 0 ? 'out' : s.banks <= 2 ? 'low' : 'ok';
    const ago = at => { const m = Math.round((Date.now() - at) / 6e4); return m < 1 ? 'ora' : m + ' min fa'; };
    const row = s => `<span class="b-name"><i class="b-dot ${st(s)}" aria-hidden="true"></i>${s.name}</span>
      <span class="b-banks"><span class="b-cells" aria-hidden="true">${Array.from({ length: s.slots }, (_, k) => `<i class="${k < s.banks ? '' : 'e'}"></i>`).join('')}</span>${s.banks}/${s.slots}</span>
      <span class="b-free">${s.slots - s.banks}</span>
      <span class="b-state ${st(s)}"><i></i>${LABEL[st(s)]}</span>
      <span class="b-time">${ago(s.at)}</span>`;
    let list = [];
    const paint = changed => {
      list = [...window.NLStations].sort((a, b) => b.at - a.at).slice(0, N);
      rows.innerHTML = list.map(s => `<li data-id="${s.id}"${s.id === changed ? ' class="flip"' : ''}>${row(s)}</li>`).join('');
    };
    document.addEventListener('nl:stations', e => { if (window.NLStations) paint(e.detail.changed); });
    if (window.NLStations) paint();
    setInterval(() => rows.querySelectorAll('li').forEach((li, k) => { const s = list[k]; if (s) li.querySelector('.b-time').textContent = ago(s.at); }), 15000);
  }
  document.querySelectorAll('[data-open-map]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    const tab = document.getElementById('tab-milano'); if (tab) tab.click();
  }));

  // home: Noleggia — mappa e lista delle stazioni vicine, con indicazioni
  const finder = document.querySelector('[data-finder]');
  if (finder) {
    const $f = sel => finder.querySelector(sel);
    const list = $f('[data-list]'), detail = $f('[data-detail]'), mapEl = $f('[data-finder-map]');
    const C0 = window.NL_CITY ? window.NL_CITY.center : { lat: 45.4641, lng: 9.1919 };
    const fromLabel = window.NL_CITY ? window.NL_CITY.fromLabel : 'dal Duomo', cityName = window.NL_CITY ? window.NL_CITY.name : 'Milano';
    let from = { ...C0 }, mine = false, sel = null, map = null, meMk = null;
    const pins = new Map();
    const R = x => x * Math.PI / 180;
    const dist = (a, b) => { const dLa = R(b.lat - a.lat), dLo = R(b.lng - a.lng), h = Math.sin(dLa / 2) ** 2 + Math.cos(R(a.lat)) * Math.cos(R(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * 6371e3 * Math.asin(Math.sqrt(h)); };
    const fmtD = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
    const mins = m => Math.max(1, Math.round(m / 80));
    const walk = m => m < 4000 ? ` · ${mins(m)} min a piedi` : '';
    const st = s => s.banks === 0 ? 'out' : s.banks <= 2 ? 'low' : 'ok';
    const nav = s => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=walking`;
    const ARR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const stations = () => (window.NL ? window.NL.stations : []);
    const sorted = () => stations().map(s => ({ s, d: dist(from, s) })).sort((a, b) => a.d - b.d);

    // colonna destra: la stazione più comoda in evidenza, sotto le altre in righe compatte
    const meta = (s, d) => `${s.addr ? s.addr.replace(', ' + cityName, '') + ' · ' : ''}${mine ? (d < 40 ? 'Sei qui' : `${fmtD(d)}${walk(d)}`) : (d < 40 ? 'In centro' : fmtD(d) + ' ' + fromLabel)}`;
    const dist1 = (s, d) => mine ? (d < 40 ? 'qui' : fmtD(d)) : (d < 40 ? 'centro' : fmtD(d));
    const cells = s => Array.from({ length: s.slots }, (_, k) => `<i class="${k < s.banks ? '' : 'e'}"></i>`).join('');
    const line = ({ s, d }) => `<li><button type="button" class="fs-line" data-id="${s.id}"><i class="dot ${st(s)}"></i><b>${s.name}</b><span>${dist1(s, d)}</span><em class="${st(s)}">${s.banks}</em></button></li>`;
    const drawList = () => {
      const rows = sorted(), best = mine ? rows.find(r => r.s.banks > 0) : null, rest = rows.filter(r => r !== best).slice(0, mine ? 7 : 8);
      // senza posizione la scheda in alto invita a trovare la stazione più vicina a te
      const ask = `<li class="fs-best ask"><small>La più vicina a te</small><b>Dove ti trovi?</b><span>Condividi la posizione: ti mostriamo la stazione più vicina e quanti minuti a piedi ci vogliono.</span><span class="acts one"><button type="button" class="btn sm" data-ask>Trovala ora</button></span></li>`;
      list.innerHTML = (!mine ? ask : '') + (best ? `<li class="fs-best"><small>La più vicina a te</small><b>${best.s.name}</b><span>${meta(best.s, best.d)}</span><span class="cells" aria-label="${best.s.banks} power bank pronti su ${best.s.slots}">${cells(best.s)}</span><span class="acts"><a class="btn sm" href="${nav(best.s)}" target="_blank" rel="noopener">Portami lì</a></span></li>` : '') +
        `<li class="fs-label">${mine ? 'Altre stazioni' : 'Tutte le stazioni'}</li>` + rest.map(line).join('');
    };
    const pinHtml = s => `<span class="mm-pin ${st(s)}${sel === s.id ? ' sel' : ''}">${s.banks}</span>`;
    const drawPins = () => {
      if (!map) return;
      stations().forEach(s => {
        let m = pins.get(s.id);
        if (!m) {
          const elx = document.createElement('div'); elx.className = 'mm-icon'; elx.setAttribute('role', 'button'); elx.setAttribute('aria-label', s.name);
          elx.addEventListener('click', e => { e.stopPropagation(); choose(s.id); });
          m = new maplibregl.Marker({ element: elx, anchor: 'center' }).setLngLat([s.lng, s.lat]).addTo(map); pins.set(s.id, m);
        }
        m.getElement().innerHTML = pinHtml(s);
        m.getElement().style.zIndex = sel === s.id ? 3 : '';
      });
    };
    const showDetail = () => {
      const s = stations().find(x => x.id === sel); if (!s) return;
      const d = dist(from, s);
      detail.innerHTML = `<button class="fs-link" type="button" data-back>← Tutte le stazioni</button><h3>${s.name}</h3>
           <p class="fs-text">${mine ? `${fmtD(d)}${walk(d)} · ` : ''}${s.banks} power bank pronti · ${s.slots - s.banks} posti per restituire</p>
           <div class="fs-actions"><a class="btn block" href="${nav(s)}" target="_blank" rel="noopener">Portami lì ${ARR}</a></div>
           <p class="fs-note">Alla stazione avvicini la carta o il telefono e prendi il power bank che si illumina.</p>`;
    };
    const choose = id => {
      const s = stations().find(x => x.id === id); if (!s) return;
      sel = id; list.hidden = true; detail.hidden = false; showDetail(); drawPins();
      if (map) map.flyTo({ center: [s.lng, s.lat], zoom: Math.max(map.getZoom(), 15), duration: 700 });
    };
    const back = () => { sel = null; detail.hidden = true; list.hidden = false; drawList(); drawPins(); fit(); };
    const fit = () => {
      if (!map) return;
      const b = new maplibregl.LngLatBounds();
      sorted().filter(({ s }) => mine || window.NL.inMilan(s)).slice(0, mine ? 5 : 25).forEach(({ s }) => b.extend([s.lng, s.lat]));
      if (mine) b.extend([from.lng, from.lat]);
      map.fitBounds(b, { padding: { top: 70, right: 70, bottom: 90, left: 60 }, maxZoom: 16, duration: map.loaded() ? 700 : 0 });
    };

    finder.addEventListener('click', e => {
      const row = e.target.closest('.fs-line'); if (row) choose(row.dataset.id);
      if (e.target.closest('[data-ask]')) $f('[data-locate]').click();
      if (e.target.closest('[data-back]')) back();
    });
    $f('[data-locate]').addEventListener('click', () => {
      const msg = $f('[data-msg]'), btn = $f('[data-locate]');
      if (!navigator.geolocation) { msg.textContent = 'Il browser non condivide la posizione.'; return; }
      btn.classList.add('busy'); msg.textContent = 'Cerco la tua posizione…';
      navigator.geolocation.getCurrentPosition(p => {
        btn.classList.remove('busy'); msg.textContent = '';
        const here = { lat: p.coords.latitude, lng: p.coords.longitude };
        if (Math.min(...stations().map(s => dist(here, s))) > 30000) { msg.textContent = `Sei lontano da ${cityName}: ti mostriamo le stazioni dal centro.`; return; }
        from = here; mine = true; btn.querySelector('span').textContent = 'Aggiorna posizione';
        if (map) { if (meMk) meMk.setLngLat([here.lng, here.lat]); else { const me = document.createElement('div'); me.innerHTML = '<span class="me-pin" title="Sei qui"></span>'; me.style.zIndex = 5; meMk = new maplibregl.Marker({ element: me, anchor: 'center' }).setLngLat([here.lng, here.lat]).addTo(map); } }
        back();
      }, () => { btn.classList.remove('busy'); msg.textContent = 'Non riusciamo a leggere la posizione: tocca una stazione sulla mappa.'; }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
    });

    // aggiornamenti in tempo reale dalla rete
    document.addEventListener('nl:stations', () => { drawPins(); if (sel == null) drawList(); else showDetail(); });
    const initMap = () => {
      if (map || !window.maplibregl || !window.NL.createMap) return;
      map = window.NL.createMap(mapEl);
      fit(); drawPins();
    };
    const fio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; fio.disconnect();
      if (navigator.permissions && navigator.geolocation) navigator.permissions.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && !mine) $f('[data-locate]').click(); }).catch(() => {});
      if (window.maplibregl && window.NLLeaflet) return initMap();
      document.addEventListener('nl:leaflet', initMap, { once: true });
      // se si arriva qui senza passare dalla mappa in alto, la libreria la carichiamo noi
      const kick = () => window.NL && window.NL.load();
      if (window.NL) kick(); else document.addEventListener('nl:stations', kick, { once: true });
    }, { rootMargin: '400px' });
    fio.observe(finder);
    if (window.NL) drawList(); else document.addEventListener('nl:stations', drawList, { once: true });
  }

  // calcolatore ricavi (pagina Partner)
  const calc = document.querySelector('[data-calc]');
  if (calc) {
    const PRICE = 1.8, PARTNER = .3, DAYS = 30;
    const eur = v => '€' + fmt.format(Math.round(v));
    const vis = calc.querySelector('#vis'), rate = calc.querySelector('#rate');
    const paint = r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
    const update = () => {
      const perDay = Math.round(vis.value * rate.value / 100);
      const grossDay = Math.round(perDay * PRICE), month = grossDay * DAYS;  // stessi conti dell'originale: 300 pers. all'8% = €387
      calc.querySelector('#vis-out').textContent = fmt.format(vis.value) + ' pers.';
      calc.querySelector('#rate-out').textContent = rate.value + ' %';
      calc.querySelector('#rev').textContent = eur(month * PARTNER);
      calc.querySelector('#per-day').textContent = fmt.format(perDay);
      calc.querySelector('#gross-day').textContent = eur(grossDay);
      calc.querySelector('#nova').textContent = '−' + eur(month * (1 - PARTNER)) + '/mese';
      paint(vis); paint(rate);
    };
    vis.addEventListener('input', update); rate.addEventListener('input', update); update();
  }
})();


// FAQ: apertura e chiusura morbide, una domanda aperta alla volta
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.faq details').forEach(d => {
    const sum = d.querySelector('summary'), body = d.querySelector('.faq-a');
    if (!body || reduce) return;
    sum.addEventListener('click', e => {
      e.preventDefault();
      if (d.dataset.busy) return;
      const open = !d.open;
      if (open) d.parentElement.querySelectorAll('details[open]').forEach(o => o !== d && o.querySelector('summary').click());
      d.dataset.busy = 1;
      if (open) d.open = true;
      const h = body.scrollHeight;
      const anim = body.animate(open ? [{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }] : [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
        { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
      anim.onfinish = () => { if (!open) d.open = false; delete d.dataset.busy; };
    });
  });
})();
