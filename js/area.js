// NovaLink — Area partner: stato della stazione del locale in tempo reale
//
// DATI: per ora d'esempio, con noleggi e restituzioni simulati.
// Collegamento ai dati veri: mettere su [data-dash]  data-feed="https://.../stazione/NL-0142.json"
// che risponda con { online, slots: [{ level, charging }|null, ...], today: {n, eur}, month: {n, eur},
//                    payout: {eur, date}, days: [{date, n, eur}] x14, events: [{t, type, slot, eur}] }
(() => {
  const root = document.querySelector('[data-dash]');
  if (!root) return;
  const $ = s => document.querySelector(s);
  const SHARE = .3, PRICE_H = 1.9, CAP = 14.9;
  const eur = v => v.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
  const hhmm = d => d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- stato d'esempio ----------
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const now = new Date();
  const slots = [100, 100, 72, null, 100, 100, 41, null].map(l => l == null ? null : { level: l, charging: l < 100 });
  const days = Array.from({ length: 14 }, (_, k) => {
    const d = new Date(now); d.setDate(d.getDate() - (13 - k));
    const wk = d.getDay(), weekend = wk === 5 || wk === 6;
    let n = Math.round((weekend ? 30 : 17) + rnd() * 10);
    if (k === 13) n = Math.round(n * Math.min(1, (now.getHours() + now.getMinutes() / 60) / 24) + 3);
    return { date: d, n, eur: n * 1.8 * SHARE };
  });
  const today = days[13];
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const month = { n: 0, eur: 0 };
  days.forEach(d => { if (d.date >= monthStart) { month.n += d.n; month.eur += d.eur; } });
  // giorni del mese prima dei 14 mostrati
  const before = Math.max(0, Math.round((days[0].date - monthStart) / 864e5));
  month.n += before * 21; month.eur += before * 21 * 1.8 * SHARE;
  const payDate = new Date(now.getFullYear(), now.getMonth() + 1, 5);
  const events = [];

  // ---------- disegno ----------
  const set = (sel, v, flash) => { const e = $(sel); if (!e || e.textContent === v) return; e.textContent = v; if (flash && !reduce) { e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); } };
  const kpis = flash => {
    set('[data-d-today-eur]', eur(today.eur), flash);
    set('[data-d-today-n]', String(today.n), flash);
    const avg = days.slice(6, 13).reduce((a, d) => a + d.n, 0) / 7;
    $('[data-d-today-cmp]').textContent = `media ultimi 7 giorni: ${Math.round(avg)}`;
    set('[data-d-month-eur]', eur(month.eur), flash);
    $('[data-d-month-n]').textContent = `${month.n} noleggi da inizio mese`;
    set('[data-d-payout]', eur(month.eur), flash);
    $('[data-d-payout-date]').textContent = 'bonifico il ' + payDate.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  };

  const slotList = $('[data-d-slots]');
  const drawSlots = pulse => {
    slotList.innerHTML = slots.map((s, i) => {
      const n = String(i + 1).padStart(2, '0');
      if (!s) return `<li class="slot empty${pulse === i ? ' pulse' : ''}"><span class="sn">SLOT ${n}</span><div class="lvl"><i></i></div><b>Posto libero</b></li>`;
      const st = s.charging ? 'charging' : 'ready';
      return `<li class="slot ${st}${pulse === i ? ' pulse' : ''}"><span class="sn">SLOT ${n}<span>${Math.round(s.level)}%</span></span><div class="lvl"><i style="--lv:${s.level}%"></i></div><b>${s.charging ? 'In ricarica' : 'Pronto'}</b></li>`;
    }).join('');
    const ready = slots.filter(s => s && !s.charging).length, charging = slots.filter(s => s && s.charging).length;
    set('[data-d-ready]', String(ready)); set('[data-d-charging]', String(charging)); set('[data-d-free]', String(slots.filter(s => !s).length));
    const alert = $('[data-d-alert]'), dot = alert.closest('li').querySelector('i');
    if (ready <= 1) { alert.closest('li').querySelector('b').textContent = 'Pochi power bank pronti'; alert.textContent = 'Abbiamo avvisato il tecnico: passa a riequilibrare la stazione.'; dot.className = 'warn'; }
    else { alert.closest('li').querySelector('b').textContent = 'Nessun problema'; alert.textContent = 'La stazione funziona regolarmente.'; dot.className = 'ok'; }
  };

  const feed = $('[data-d-feed]');
  const ICON = {
    rent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    ret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  };
  const drawEvent = ev => {
    const li = document.createElement('li');
    li.className = ev.type;
    li.innerHTML = ev.type === 'rent'
      ? `<span class="fi">${ICON.rent}</span><div><b>Noleggio</b><span>Slot ${ev.slot} · power bank al ${ev.level}%</span></div><time>${hhmm(ev.t)}</time>`
      : `<span class="fi">${ICON.ret}</span><div><b>Restituzione <span class="amt" style="display:inline">+${eur(ev.eur)}</span></b><span>Slot ${ev.slot} · ${ev.from}</span></div><time>${hhmm(ev.t)}</time>`;
    feed.prepend(li);
    while (feed.children.length > 12) feed.lastChild.remove();
  };

  // grafico a barre, 14 giorni
  const chart = $('[data-d-chart]');
  const tip = document.createElement('div'); tip.className = 'tip'; chart.append(tip);
  const drawChart = () => {
    const W = chart.clientWidth, H = chart.clientHeight, padL = 30, padB = 24, padT = 8;
    const max = Math.ceil(Math.max(...days.map(d => d.n)) / 10) * 10;
    const step = (W - padL) / days.length, bw = Math.min(26, step - 6);
    const y = v => padT + (H - padT - padB) * (1 - v / max);
    let g = '', b = '', x = '';
    [0, max / 2, max].forEach(v => { g += `<line x1="${padL}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${padL - 8}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`; });
    days.forEach((d, i) => {
      const cx = padL + step * i + step / 2, top = y(d.n), h = Math.max(1, y(0) - top), r = Math.min(4, h);
      // barra con angoli arrotondati solo in alto, appoggiata alla base
      b += `<rect class="hit" data-i="${i}" x="${cx - step / 2}" y="${padT}" width="${step}" height="${H - padT - padB}"/>`;
      b += `<path class="bar${i === 13 ? ' today' : ''}" data-i="${i}" d="M${cx - bw / 2},${y(0)}V${top + r}q0,-${r} ${r},-${r}h${bw - 2 * r}q${r},0 ${r},${r}V${y(0)}z"/>`;
      if (i % 2 === 1 || i === 13) x += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${i === 13 ? 'oggi' : d.date.toLocaleDateString('it-IT', { day: 'numeric', month: 'numeric' })}</text>`;
    });
    chart.querySelector('svg')?.remove();
    chart.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Noleggi giornalieri degli ultimi 14 giorni"><g class="grid">${g}</g><g>${b}</g><g class="xl">${x}</g></svg>`);
    const svg = chart.querySelector('svg');
    svg.querySelectorAll('.hit').forEach(h => {
      h.addEventListener('pointerenter', () => {
        const i = +h.dataset.i, d = days[i], bar = svg.querySelector(`.bar[data-i="${i}"]`);
        svg.classList.add('hov'); svg.querySelectorAll('.bar.on').forEach(e => e.classList.remove('on')); bar.classList.add('on');
        tip.innerHTML = `<b>${i === 13 ? 'Oggi' : d.date.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })}</b>${d.n} noleggi · ${eur(d.eur)} per te`;
        tip.style.left = Math.min(Math.max(+h.getAttribute('x') + step / 2, 80), W - 80) + 'px'; tip.style.top = y(d.n) + 'px'; tip.classList.add('on');
      });
    });
    svg.addEventListener('pointerleave', () => { svg.classList.remove('hov'); svg.querySelectorAll('.bar.on').forEach(e => e.classList.remove('on')); tip.classList.remove('on'); });
    const tot = days.reduce((a, d) => a + d.n, 0);
    $('[data-d-14-n]').textContent = tot; $('[data-d-14-eur]').textContent = eur(days.reduce((a, d) => a + d.eur, 0));
    $('[data-d-table] tbody').innerHTML = days.map(d => `<tr><td>${d.date.toLocaleDateString('it-IT')}</td><td>${d.n}</td><td>${eur(d.eur)}</td></tr>`).join('');
  };

  // ---------- simulazione: noleggi, restituzioni, ricarica ----------
  const ZONES = ['da Brera', 'da Corso Como', 'dai Navigli', 'da Porta Venezia', 'da Isola', 'da questa stazione', 'da Duomo'];
  const rent = () => {
    const ready = slots.map((s, i) => s && s.level >= 80 ? i : -1).filter(i => i >= 0);
    if (!ready.length) return false;
    const i = ready[Math.floor(Math.random() * ready.length)], level = Math.round(slots[i].level);
    slots[i] = null; today.n++; month.n++;
    const ev = { t: new Date(), type: 'rent', slot: i + 1, level };
    events.push(ev); drawEvent(ev); drawSlots(i); kpis(true); drawChart();
    return true;
  };
  const giveBack = () => {
    const free = slots.map((s, i) => s ? -1 : i).filter(i => i >= 0);
    if (!free.length) return false;
    const i = free[Math.floor(Math.random() * free.length)];
    const hours = .5 + Math.random() * 3, gross = Math.min(CAP, Math.ceil(hours) * PRICE_H), mine = gross * SHARE;
    slots[i] = { level: 15 + Math.round(Math.random() * 35), charging: true };
    today.eur += mine; month.eur += mine; today.n += 0;
    const ev = { t: new Date(), type: 'ret', slot: i + 1, eur: mine, from: 'noleggiato ' + ZONES[Math.floor(Math.random() * ZONES.length)] };
    events.push(ev); drawEvent(ev); drawSlots(i); kpis(true); drawChart();
    return true;
  };

  // storico iniziale della serata
  const seedFeed = () => {
    const base = Date.now();
    [['ret', 6, 52], ['rent', 4, 38], ['rent', 8, 31], ['ret', 7, 24], ['rent', 2, 17], ['ret', 4, 9], ['rent', 1, 4]].forEach(([type, slot, minAgo]) => {
      drawEvent({ t: new Date(base - minAgo * 6e4), type, slot, level: 100, eur: (1 + Math.floor(Math.random() * 3)) * SHARE, from: 'noleggiato ' + ZONES[slot % ZONES.length] });
    });
  };

  let lastSeen = Date.now();
  const tickSeen = () => { const s = Math.round((Date.now() - lastSeen) / 1000); $('[data-d-seen]').textContent = s < 5 ? 'ora' : s + ' s fa'; };

  const simulate = () => {
    const step = () => {
      const free = slots.filter(s => !s).length;
      (Math.random() < (free > 3 ? .3 : free === 0 ? 1 : .55) ? rent() : giveBack()) || rent() || giveBack();
      setTimeout(step, 6000 + Math.random() * 7000);
    };
    setTimeout(step, 3500);
    // ricarica: +1% ogni 1,5 s fino al 100%
    setInterval(() => {
      let changed = false;
      slots.forEach(s => { if (s && s.charging) { s.level = Math.min(100, s.level + 1); if (s.level >= 100) s.charging = false; changed = true; } });
      if (changed) {
        slots.forEach((s, i) => {
          const li = slotList.children[i]; if (!s || !li) return;
          li.querySelector('.lvl i').style.setProperty('--lv', s.level + '%');
          li.querySelector('.sn span').textContent = Math.round(s.level) + '%';
          if (!s.charging && li.classList.contains('charging')) drawSlots();
        });
      }
      lastSeen = Date.now();
    }, 1500);
    setInterval(tickSeen, 1000);
  };

  const visit = new Date(now); visit.setDate(visit.getDate() + ((9 - visit.getDay()) % 7 || 7));
  $('[data-d-visit]').textContent = visit.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) + ', mattina';

  kpis(false); drawSlots(); seedFeed(); drawChart();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawChart, 120); });
  if (!root.dataset.feed) simulate();
  // TODO con data-feed: leggere lo stato reale ogni 10 s e ridisegnare (stessa struttura di sopra)
})();
