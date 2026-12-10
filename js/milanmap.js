// NovaLink — mappa in tempo reale delle stazioni a Milano (scheda nella home)
//
// DATI: finché il sito non è collegato al sistema NovaLink, le stazioni qui sotto sono
// d'esempio e lo stato si muove da solo (noleggi e restituzioni simulati).
// Mappa: MapLibre con dati OpenFreeMap (OpenStreetMap) e stile disegnato per NovaLink.
// Per i dati veri basta mettere sull'elemento  data-feed="https://.../stazioni.json"
// che risponda con: [{ "id": "...", "name": "...", "lat": 45.46, "lng": 9.19, "slots": 8, "banks": 5 }, ...]
(() => {
  const el = document.querySelector('[data-milan-map]');
  if (!el) return;
  const deck = el.closest('[data-deck]');

  // stazioni NovaLink reali: [codice, locale, indirizzo, lat, lng, posti]
  // (coordinate da OpenStreetMap; i posti per stazione sono da confermare, per ora 8)
  // le pagine dimostrative di altre città (es. barcellona.html) passano le loro stazioni in window.NL_CITY
  const CITY = window.NL_CITY || null;
  const REAL = CITY ? CITY.stations : [
    ['NOVA001', 'Gecko 23', 'Via Brembo 23, Milano', 45.4445163, 9.2079585, 8],
    ['NOVA002', 'Palenquera', 'Alzaia Naviglio Pavese 2, Milano', 45.4519216, 9.1776879, 8],
    ['NOVA003', 'Ungaro 1956', 'Via Vittor Pisani 13, Milano', 45.4821862, 9.2000744, 8],
    ['NOVA004', 'Officine Sbiellate', 'Via Pietro Teulié 20, Milano', 45.4500833, 9.1859282, 8],
    ['NOVA005', 'Riad Yacout', 'Via Cadore 23, Milano', 45.4579058, 9.2132671, 8],
    ['NOVA006', 'Veranda', 'Via Bezzecca 6, Milano', 45.4608933, 9.2101132, 8],
    ['NOVA007', "Caffè dell'Abate", 'Via Alessandro Brambilla 47, Pavia', 45.2007561, 9.1501553, 8],
    ['NOVA010', 'Kursaal Club', 'Lungomare Argentina 7, Bordighera', 43.7783995, 7.6620700, 8],
    ['NOVA008', 'QUO Hostel', 'Viale Regina Margherita 9, Milano', 45.4582226, 9.2047312, 8],
    // stesso indirizzo dell'ostello: spostato di pochi metri perché i due pin non si sovrappongano
    ['NOVA011', 'QUO Bar', 'Viale Regina Margherita 9, Milano', 45.4580626, 9.2050312, 8],
  ];

  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const status = s => s.banks === 0 ? 'out' : s.banks <= 2 ? 'low' : 'ok';
  const LABEL = { ok: 'Disponibile', low: 'Quasi esaurita', out: 'Esaurita' };
  // lo stato (power bank presenti) resta simulato finché non arriva il collegamento al sistema NovaLink
  const stations = REAL.map(([code, name, addr, lat, lng, slots]) => {
    const r = rnd();
    const banks = r < .1 ? 1 + Math.round(rnd()) : 3 + Math.floor(rnd() * (slots - 3));
    return { id: code, code, name, addr, lat, lng, slots, banks, at: Date.now() - Math.round(rnd() * 45 * 6e4) };
  });
  // le mappe si inquadrano su Milano: le stazioni fuori città (es. Pavia) si vedono allontanando la mappa
  const DUOMO = CITY ? CITY.center : { lat: 45.4641, lng: 9.1919 };
  const BOX = CITY ? CITY.box : [.12, .17];
  const inMilan = s => Math.abs(s.lat - DUOMO.lat) < BOX[0] && Math.abs(s.lng - DUOMO.lng) < BOX[1];
  const LANDMARK = CITY ? CITY.landmark : { name: 'Duomo', lat: 45.4641, lng: 9.1919 };

  // il tabellone della home ascolta questi aggiornamenti
  const emit = id => document.dispatchEvent(new CustomEvent('nl:stations', { detail: { stations, changed: id } }));
  window.NLStations = stations;
  // usata dalla sezione Noleggia: centra la stazione sulla mappa, prenota e annulla
  window.NL = {
    stations,
    focus: id => { const s = stations.find(x => x.id === id), m = markers.get(id); if (map && s) { map.flyTo({ center: [s.lng, s.lat], zoom: 15, duration: 800 }); if (m) setTimeout(() => m.togglePopup(), 850); } },
    load: () => load(),
    reserve: id => { const s = stations.find(x => x.id === id); if (!s || s.banks < 1) return false; s.banks--; s.reserved = (s.reserved || 0) + 1; s.at = Date.now(); draw(s, true); totals(); emit(s.id); return true; },
    release: id => { const s = stations.find(x => x.id === id); if (!s || !s.reserved) return; s.reserved--; s.banks++; s.at = Date.now(); draw(s, true); totals(); emit(s.id); },
  };

  const stationsOut = document.querySelector('[data-mm-stations]'), banksOut = document.querySelector('[data-mm-banks]');
  const totals = () => {
    if (stationsOut) stationsOut.textContent = stations.length;
    if (banksOut) banksOut.textContent = stations.reduce((a, s) => a + s.banks, 0);
  };

  const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 10 ? 'ora' : s < 60 ? s + ' s fa' : Math.round(s / 60) + ' min fa'; };
  const popup = s => {
    const st = status(s), free = s.slots - s.banks;
    const cells = Array.from({ length: s.slots }, (_, k) => `<i class="${k < s.banks ? '' : 'e'}"></i>`).join('');
    return `<div class="mm-pop"><small>NovaLink · ${s.code}</small><b class="mm-name">${s.name}</b><span class="mm-addr">${s.addr}</span><b class="${st}">${LABEL[st]}</b>
      <div class="mm-cells" aria-hidden="true">${cells}</div>
      <ul><li>Power bank da noleggiare <b>${s.banks}</b></li><li>Posti liberi per restituire <b>${free}</b></li></ul>
      ${free === 0 ? '<span class="mm-upd" style="color:#ef5a5a">Piena: restituisci in una stazione vicina</span>' : ''}
      <span class="mm-upd">Aggiornato ${ago(s.at)}</span></div>`;
  };

  // ---------- stile della mappa: "NovaLink Notte" ----------
  // due versioni nello stesso stile:
  //  'scenic' (apertura): solo i grandi assi in neon su fondo scuro, nessun nome, vista inclinata
  //  'useful' (Noleggia): vie e nomi leggibili per orientarsi a piedi, neon più discreto sui grandi assi
  // il verde viene dal colore del sito (variabili CSS), così mappa e pagina restano sempre uguali
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const C = { bg: '#070c11', water: '#050a0e', waterLine: '#0c2630', neon: css('--green') || '#4bd26a', neonCore: css('--green-2') || '#a8f7b9', labelHalo: '#070c11' };
  const mix = (hex, a, bg = C.bg) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const f = h(hex.length === 4 ? '#' + [...hex.slice(1)].map(c => c + c).join('') : hex), b = h(bg);
    return '#' + f.map((v, i) => Math.round(v * a + b[i] * (1 - a)).toString(16).padStart(2, '0')).join(''); };
  const name = ['coalesce', ['get', 'name:it'], ['get', 'name:latin'], ['get', 'name']];
  const w = (a, b) => ['interpolate', ['exponential', 1.6], ['zoom'], 11, a, 17, b];
  const CLS = list => ['in', ['get', 'class'], ['literal', list]];
  const MAJOR = ['all', CLS(['primary', 'trunk', 'motorway']), ['!=', ['get', 'ramp'], 1]], MID = CLS(['secondary', 'tertiary']), MINOR = CLS(['minor', 'service']);
  const round = { 'line-cap': 'round', 'line-join': 'round' };
  const T = (id, filter, paint, extra = {}) => ({ id, type: 'line', source: 'omt', 'source-layer': 'transportation', filter, layout: round, paint, ...extra });
  const style = (kind = 'useful') => {
    const scenic = kind === 'scenic';
    const layers = [
      { id: 'bg', type: 'background', paint: { 'background-color': C.bg } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.water } },
      { id: 'water-edge', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': C.waterLine, 'line-width': .8, 'line-opacity': scenic ? .5 : 1 } },
    ];
    if (scenic) {
      // via di mezzo: tessuto delle vie appena accennato, fili verdi leggeri sulle vie medie, grandi assi protagonisti
      layers.push(T('road-minor', MINOR, { 'line-color': '#0d161d', 'line-width': w(.3, 3.5) }, { minzoom: 12.5 }));
      layers.push(T('road-mid', MID, { 'line-color': '#111d25', 'line-width': w(.5, 5) }));
      layers.push(T('road-mid-neon', MID, { 'line-color': ['interpolate', ['linear'], ['zoom'], 11, mix(C.neon, .07), 15, mix(C.neon, .2)], 'line-width': w(.3, 1) }));
      layers.push(T('road-glow-wide', MAJOR, { 'line-color': C.neon, 'line-opacity': .06, 'line-blur': 12, 'line-width': w(12, 36) }));
      layers.push(T('road-glow', MAJOR, { 'line-color': C.neon, 'line-opacity': .2, 'line-blur': 5, 'line-width': w(4.5, 13) }));
      layers.push(T('road-tube', MAJOR, { 'line-color': mix(C.neon, .2), 'line-width': w(4.2, 14) }));
      layers.push(T('road-neon', MAJOR, { 'line-color': mix(C.neon, .95), 'line-blur': .4, 'line-width': w(1, 2.8) }));
      layers.push({ id: 'place', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 12, filter: CLS(['suburb', 'quarter']), layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 10, 'text-transform': 'uppercase', 'text-letter-spacing': .16, 'text-max-width': 8, 'text-pitch-alignment': 'map' }, paint: { 'text-color': '#323e47', 'text-halo-color': C.labelHalo, 'text-halo-width': 1.2 } });
    } else {
      // versione utile: strade in grigi leggibili, nomi delle vie e dei quartieri
      layers.push({ id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': '#0a1611' } });
      layers.push(T('road-minor', MINOR, { 'line-color': '#141f28', 'line-width': w(.4, 6) }, { minzoom: 13 }));
      layers.push(T('road-mid', MID, { 'line-color': '#1c2a35', 'line-width': w(.8, 9) }));
      layers.push(T('road-glow', MAJOR, { 'line-color': C.neon, 'line-opacity': .14, 'line-blur': 3, 'line-width': w(3, 12) }));
      layers.push(T('road-major', MAJOR, { 'line-color': '#1f3b2c', 'line-width': w(1.4, 11) }));
      layers.push(T('road-neon', MAJOR, { 'line-color': mix(C.neon, .6, '#1f3b2c'), 'line-width': w(.5, 1.6) }));
      layers.push({ id: 'road-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10, 17, 12.5] }, paint: { 'text-color': '#7c8a94', 'text-halo-color': C.labelHalo, 'text-halo-width': 1.4 } });
      layers.push({ id: 'place', type: 'symbol', source: 'omt', 'source-layer': 'place', filter: CLS(['suburb', 'quarter', 'neighbourhood']), layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 11, 10, 15, 12], 'text-transform': 'uppercase', 'text-letter-spacing': .14, 'text-max-width': 8 }, paint: { 'text-color': '#5d6b75', 'text-halo-color': C.labelHalo, 'text-halo-width': 1.4 } });
    }
    return { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } }, layers };
  };

  // crea una mappa NovaLink in un contenitore (usata anche dalla sezione Noleggia)
  const createMap = (container, kind = 'useful') => {
    const ml = window.maplibregl;
    const m = new ml.Map({
      container, style: style(kind), center: [DUOMO.lng, DUOMO.lat], zoom: 12.4, minZoom: CITY && CITY.minZoom || 10.5, maxZoom: 17.5,
      antialias: true, pixelRatio: Math.min(3, Math.max(2, window.devicePixelRatio || 1)), dragRotate: false, touchPitch: false, pitchWithRotate: false, cooperativeGestures: true, attributionControl: false,
      locale: {
        'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rotella per zoomare la mappa',
        'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rotella per zoomare la mappa',
        'CooperativeGesturesHandler.MobileHelpText': 'Usa due dita per muovere la mappa',
        'NavigationControl.ZoomIn': 'Avvicina', 'NavigationControl.ZoomOut': 'Allontana',
      },
    });
    m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    m.addControl(new ml.AttributionControl({ compact: true }), 'bottom-right');
    // i crediti restano chiusi nel pulsante (i), si aprono al tocco
    const shut = () => { const a = container.querySelector('.maplibregl-ctrl-attrib'); if (a) a.classList.remove('maplibregl-compact-show'); };
    m.on('load', shut); m.once('idle', shut); setTimeout(shut, 1500); setTimeout(shut, 4000);
    m.touchZoomRotate.disableRotation();
    // alone neon sotto ogni stazione
    m.on('load', () => {
      // il Duomo scritto esattamente come i nomi dei quartieri della stessa mappa
      m.addSource('landmark', { type: 'geojson', data: { type: 'Feature', properties: { name: LANDMARK.name }, geometry: { type: 'Point', coordinates: [LANDMARK.lng, LANDMARK.lat] } } });
      const place = m.getLayer('place') && m.getStyle().layers.find(l => l.id === 'place');
      if (place) m.addLayer({ id: 'landmark-label', type: 'symbol', source: 'landmark', minzoom: place.minzoom || 0, layout: { ...place.layout, 'text-field': ['get', 'name'], 'text-allow-overlap': true }, paint: { ...place.paint } }, 'place');
      m.addSource('nl', { type: 'geojson', data: geo() });
      const col = ['match', ['get', 'st'], 'out', '#ef5a5a', 'low', '#f2b544', C.neon];
      m.addLayer({ id: 'nl-halo-wide', type: 'circle', source: 'nl', paint: { 'circle-color': col, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 30, 16, 64], 'circle-blur': 1, 'circle-opacity': .22 } });
      m.addLayer({ id: 'nl-halo', type: 'circle', source: 'nl', paint: { 'circle-color': col, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 15, 16, 30], 'circle-blur': .8, 'circle-opacity': .55 } });
      maps.add(m);
      // le stazioni "respirano": l'alone si accende e si spegne piano
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const t0 = performance.now();
        const breathe = t => {
          if (!m.getLayer('nl-halo')) return;
          const k = (Math.sin((t - t0) / 900) + 1) / 2;
          m.setPaintProperty('nl-halo-wide', 'circle-opacity', .12 + k * .2);
          m.setPaintProperty('nl-halo', 'circle-opacity', .4 + k * .25);
          requestAnimationFrame(breathe);
        };
        requestAnimationFrame(breathe);
      }
    });
    return m;
  };
  const maps = new Set();
  const geo = () => ({ type: 'FeatureCollection', features: stations.map(s => ({ type: 'Feature', properties: { st: status(s) }, geometry: { type: 'Point', coordinates: [s.lng, s.lat] } })) });
  const refreshHalos = () => maps.forEach(m => { const src = m.getSource('nl'); if (src) src.setData(geo()); });
  const pinEl = s => { const d = document.createElement('div'); d.className = 'mm-icon'; d.innerHTML = pinHtml(s); return d; };
  window.NL.createMap = createMap; window.NL.pinEl = pinEl; window.NL.status = status; window.NL.inMilan = inMilan; window.NL.center = DUOMO; window.NL.city = CITY;

  let map;
  const markers = new Map();
  const pinHtml = s => `<span class="mm-pin ${status(s)}${s.banks === s.slots ? ' full' : ''}">${s.banks}</span>`;
  const draw = (s, ping) => {
    refreshHalos();
    const m = markers.get(s.id);
    if (!m) return;
    const pin = m.getElement().querySelector('.mm-pin');
    if (pin) {
      pin.className = `mm-pin ${status(s)}${s.banks === s.slots ? ' full' : ''}`;
      pin.textContent = s.banks;
      if (ping) { pin.classList.remove('ping'); void pin.offsetWidth; pin.classList.add('ping'); }
    }
    const pop = m.getPopup(); if (pop && pop.isOpen()) pop.setHTML(popup(s));
  };
  const addMarker = s => {
    const ml = window.maplibregl;
    const pop = new ml.Popup({ offset: 20, maxWidth: '260px', className: 'nl-popup', focusAfterOpen: false }).setHTML(popup(s));
    pop.on('open', () => pop.setHTML(popup(s)));
    const m = new ml.Marker({ element: pinEl(s), anchor: 'center' }).setLngLat([s.lng, s.lat]).setPopup(pop).addTo(map);
    m.getElement().setAttribute('aria-label', s.name);
    markers.set(s.id, m);
  };
  const fitAll = () => {
    const b = new window.maplibregl.LngLatBounds();
    stations.filter(inMilan).forEach(s => b.extend([s.lng, s.lat]));
    // nell'apertura a tutto schermo il testo sta a sinistra: le stazioni si inquadrano nella parte libera a destra
    const wide = el.clientWidth > 960;
    map.fitBounds(b, { padding: wide ? { top: 150, left: Math.round(el.clientWidth * .5), right: 90, bottom: 170 } : { top: 70, left: 24, right: 24, bottom: 120 }, duration: 0 });
  };

  const init = () => {
    map = createMap(el, 'scenic');
    fitAll();
    // vista inclinata: la città si allontana verso l'orizzonte
    map.jumpTo({ pitch: el.clientWidth > 960 ? 50 : 35, bearing: -14 });
    stations.forEach(addMarker);
    totals();
    // la mappa dell'apertura parte bloccata: si sblocca con il lucchetto
    const lockBtn = document.querySelector('[data-map-lock]');
    const H = ['dragPan', 'scrollZoom', 'boxZoom', 'doubleClickZoom', 'touchZoomRotate', 'keyboard'];
    const setLock = on => {
      H.forEach(h => map[h] && map[h][on ? 'disable' : 'enable']());
      if (!on) map.touchZoomRotate.disableRotation();
      el.classList.toggle('locked', on);
      if (on) markers.forEach(m => { const p = m.getPopup(); if (p && p.isOpen()) p.remove(); });
      if (lockBtn) {
        lockBtn.setAttribute('aria-pressed', !on);
        const t = on ? 'Sblocca la mappa' : 'Blocca la mappa';
        lockBtn.setAttribute('aria-label', t); lockBtn.title = t;
      }
    };
    if (lockBtn) {
      setLock(true);
      lockBtn.addEventListener('click', () => {
        const unlock = el.classList.contains('locked');
        setLock(!unlock);
        // mentre si usa la mappa, le schede non si alternano
        if (unlock && deck) deck.dispatchEvent(new CustomEvent('deck:hold'));
      });
    }
    el.addEventListener('pointerdown', () => !el.classList.contains('locked') && deck && deck.dispatchEvent(new CustomEvent('deck:hold')));
    if (deck) deck.addEventListener('deck:show', () => setTimeout(() => map.resize(), 50));
    if (el.dataset.feed) live(el.dataset.feed);
  };

  // dati veri dal sistema NovaLink
  const live = url => {
    const pull = () => fetch(url, { cache: 'no-store' }).then(r => r.json()).then(list => {
      list.forEach(n => {
        let s = stations.find(x => x.id === n.id);
        if (!s) {
          s = { ...n, at: Date.now() }; stations.push(s); addMarker(s);
        } else if (s.banks !== n.banks) { s.banks = n.banks; s.at = Date.now(); draw(s, true); emit(s.id); }
      });
      totals();
    }).catch(() => {});
    // le prime stazioni d'esempio spariscono quando arrivano quelle vere
    stations.splice(0).forEach(s => markers.get(s.id).remove());
    markers.clear();
    pull(); setInterval(pull, 15000);
  };

  // noleggi e restituzioni d'esempio
  const simulate = () => {
    const step = () => {
      const s = stations[Math.floor(Math.random() * stations.length)];
      // le stazioni tendono verso metà carica, come in una rete ben gestita
      const up = Math.random() < .5 + (s.slots / 2 - s.banks) * .06;
      const next = Math.max(0, Math.min(s.slots, s.banks + (up ? 1 : -1)));
      if (next !== s.banks) { s.banks = next; s.at = Date.now(); draw(s, true); totals(); emit(s.id); }
      setTimeout(step, 1800 + Math.random() * 2600);
    };
    setTimeout(step, 1500);
    // aggiorna il "x s fa" nella scheda aperta
    setInterval(() => stations.forEach(s => { const m = markers.get(s.id), p = m && m.getPopup(); if (p && p.isOpen()) p.setHTML(popup(s)); }), 5000);
  };

  // ---------- riquadro in basso a destra nell'apertura: porta a Noleggia e cerca la stazione più vicina ----------
  const box = document.querySelector('[data-dock-box]');
  if (box) box.addEventListener('click', e => {
    e.preventDefault();
    const r = document.getElementById('noleggia'); if (r) r.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => { const b = document.querySelector('[data-locate]'); if (b) b.click(); }, 700);
  });

  // MapLibre si carica solo quando una mappa sta per vedersi
  let loading = false;
  const load = () => {
    if (loading) return; loading = true;
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';
    css.integrity = 'sha384-MinO0mNliZ3vwppuPOUnGa+iq619pfMhLVUXfC4LHwSCvF9H+6P/KO4Q7qBOYV5V'; css.crossOrigin = 'anonymous';
    document.head.prepend(css);
    const js = document.createElement('script');
    js.src = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js';
    js.integrity = 'sha384-SYKAG6cglRMN0RVvhNeBY0r3FYKNOJtznwA0v7B5Vp9tr31xAHsZC0DqkQ/pZDmj'; js.crossOrigin = 'anonymous';
    js.onload = () => { init(); window.NLLeaflet = true; document.dispatchEvent(new Event('nl:leaflet')); };
    js.onerror = () => { el.innerHTML = '<p class="mm-note">Mappa non disponibile in questo momento.</p>'; };
    document.head.append(js);
  };
  // lo stato si muove anche prima che la mappa sia caricata (serve al tabellone)
  totals(); emit(null);
  if (!el.dataset.feed) simulate();
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '300px' });
  io.observe(el.closest('.hero-media') || el);
})();
