// Reiter „Spieler“ und das eigene Training: Spielerliste, Verlauf, Spielstände sichern und laden.
// main.js übergibt, was gebraucht wird (Einstellungen, App, Rückmeldungen).
import { newProfile, completeProfile, rankOf, analyze, ageOf, dayReport, weekReport } from '../profile.js';
import { games, categories } from '../games/index.js';
import { createCloud, deleteCloud, formatCode, listShares, createShare, deleteShare, shareUrl, parseShare, addFriend, removeFriend, fetchFriend, friendCache, refreshFriends } from '../cloud.js';
import { qrSvg } from '../qr.js';
import { tr } from '../i18n.js';

const $ = (s) => document.querySelector(s);

/**
 * ctx = { app, config, saveConfig, refreshSetup, setMessage, brand }.
 * Verbindet die Knöpfe und liefert render(), das Liste, Verlauf und Ankreuzliste neu zeichnet.
 */
export function initPlayersPanel({ app, config, saveConfig, refreshSetup, setMessage, brand, restorePlayer }) {
  const BRAND = brand;
  function renderPlayers() {
    $('#players').replaceChildren(...config.profiles.map((p) => {
      const row = document.createElement('div');
      row.className = 'player';
      const pick = Object.assign(document.createElement('input'), { type: 'radio', name: 'player', checked: p.id === config.current });
      pick.setAttribute('aria-label', `${p.name} auswählen`);
      pick.onchange = () => { config.current = p.id; saveConfig(); refreshSetup(); app.menu(); };
      const name = Object.assign(document.createElement('input'), { type: 'text', value: p.name, maxLength: 14 });
      name.setAttribute('aria-label', 'Name');
      name.onchange = () => { p.name = name.value.trim() || p.name; saveConfig(); refreshSetup(); app.menu(); };
      const age = Object.assign(document.createElement('input'), { type: 'number', min: 3, max: 99, placeholder: 'Alter', value: ageOf(p) ?? '' });
      age.className = 'age';
      age.setAttribute('aria-label', `Alter von ${p.name}`);
      age.onchange = () => {
        const years = Math.round(Number(age.value));
        p.birthYear = age.value && years >= 3 && years <= 99 ? new Date().getFullYear() - years : null;
        saveConfig();
        refreshSetup();
      };
      const rank = Object.assign(document.createElement('span'), { className: 'rank', textContent: `${rankOf(p.xp).name} · ${p.xp} Punkte` });
      const del = Object.assign(document.createElement('button'), { textContent: 'Löschen', disabled: config.profiles.length < 2 });
      del.onclick = () => {
        if (!confirm(`${p.name} mit allen Bestwerten und Abzeichen löschen?`)) return;
        config.profiles = config.profiles.filter((x) => x !== p);
        deleteCloud(p).catch(() => {}); // auch die Punktestände auf dem Server
        if (config.current === p.id) config.current = config.profiles[0].id;
        saveConfig();
        refreshSetup();
        app.menu();
      };
      const lefty = document.createElement('label');
      lefty.className = 'lefty';
      const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !!p.lefty });
      box.onchange = () => { p.lefty = box.checked; saveConfig(); };
      lefty.append(box, ' Linkshänder');
      const number = Object.assign(document.createElement('input'), { type: 'number', min: 1, max: 99, placeholder: 'Nr.', value: p.number ?? '' });
      number.className = 'shirt-no';
      number.setAttribute('aria-label', `Rückennummer von ${p.name}`);
      number.onchange = () => {
        const n = Math.round(Number(number.value));
        p.number = number.value && n >= 1 && n <= 99 ? n : null;
        number.value = p.number ?? '';
        saveConfig();
        app.menu();
      };
      const kit = document.createElement('select');
      kit.className = 'kit';
      kit.setAttribute('aria-label', `Trikot von ${p.name}`);
      for (const [value, label] of [['blau', 'Blaues Trikot'], ['weiss', 'Weisses Trikot']]) {
        kit.append(Object.assign(document.createElement('option'), { value, textContent: label, selected: p.kit === value }));
      }
      kit.onchange = () => { p.kit = kit.value; saveConfig(); app.menu(); };
      // Server: der Code des Spielers (dort liegen nur die Punktestände, ohne Namen)
      const cloud = Object.assign(document.createElement('span'), { className: 'cloud' });
      if (p.cloud) {
        cloud.append(Object.assign(document.createElement('span'), { className: 'cloud-code', textContent: `Code ${formatCode(p.cloud)}`, title: 'Mit diesem Code holt man die Punkte und Abzeichen zurück' }));
        const save = Object.assign(document.createElement('button'), { type: 'button', className: 'code-save', textContent: 'Als Bild speichern', title: 'Den Code als Bild herunterladen, zum Aufheben oder Ausdrucken' });
        save.onclick = () => downloadCodeCard(p).catch(() => setMessage('Das Bild ließ sich nicht erstellen.'));
        cloud.append(save);
      } else {
        // sollte automatisch kommen; hängt es, kann man es hier gleich nochmal versuchen
        const get = Object.assign(document.createElement('button'), { textContent: 'Code anzeigen' });
        get.onclick = async () => {
          get.disabled = true;
          try { await createCloud(p); saveConfig(); renderPlayers(); } catch {
            get.disabled = false;
            setMessage('Der Server ist gerade nicht erreichbar – der Code kommt automatisch, sobald er läuft.');
          }
        };
        cloud.append(get);
      }
      // Aufgeräumt in drei Teilen: wer (Auswahl, Name, Rang) · Angaben mit sichtbarer Beschriftung · Code und Löschen
      const labeled = (text, control) => {
        const l = Object.assign(document.createElement('label'), { className: 'mini' });
        l.append(Object.assign(document.createElement('span'), { textContent: text }), control);
        return l;
      };
      const who = Object.assign(document.createElement('div'), { className: 'p-who' });
      who.append(pick, name, rank);
      const facts = Object.assign(document.createElement('div'), { className: 'p-facts' });
      facts.append(labeled('Nr.', number), labeled('Trikot', kit), labeled('Alter', age), lefty);
      const acts = Object.assign(document.createElement('div'), { className: 'p-acts' });
      acts.append(cloud, del);
      row.append(who, facts, acts);
      return row;
    }));
  }

  /** Ankreuzliste für das eigene Training, nach Schwerpunkten gruppiert. */
  function renderCustom() {
    const chosen = new Set(config.custom?.ids ?? []);
    $('#custom-seconds').value = String(config.custom?.seconds ?? 40);
    const store = () => {
      // Reihenfolge wie im Menü
      config.custom = { ids: games.filter((g) => chosen.has(g.id)).map((g) => g.id), seconds: Number($('#custom-seconds').value) };
      saveConfig();
    };
    // je Gruppe: Überschrift mit „alle“ / „keine“
    const head = (cat) => {
      const h = Object.assign(document.createElement('div'), { className: 'cg-head' });
      const all = Object.assign(document.createElement('button'), { type: 'button', className: 'link', textContent: 'alle' });
      const none = Object.assign(document.createElement('button'), { type: 'button', className: 'link', textContent: 'keine' });
      all.onclick = () => { for (const g of cat.games) chosen.add(g.id); store(); renderCustom(); };
      none.onclick = () => { for (const g of cat.games) chosen.delete(g.id); store(); renderCustom(); };
      h.append(Object.assign(document.createElement('b'), { textContent: cat.name }), all, none);
      return h;
    };
    $('#custom-games').replaceChildren(...categories.flatMap((cat) => [
      head(cat),
      ...cat.games.map((game) => {
        const label = document.createElement('label');
        const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: chosen.has(game.id) });
        box.onchange = () => {
          if (box.checked) chosen.add(game.id); else chosen.delete(game.id);
          store();
        };
        label.append(box, ` ${game.name}`);
        return label;
      }),
    ]));
  }

  const el = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids);
    return node;
  };
  const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const niceDate = (d) => { const [y, m, day] = d.split('-'); return `${DAYS[new Date(`${d}T12:00:00`).getDay()]}, ${Number(day)}.${Number(m)}.${y}`; };
  const num = (n) => Number(n).toLocaleString('de-DE');
  let openGame = null; // welche Übung gerade aufgeklappt ist

  /** Verlaufskurve einer Übung: Punkte Runde für Runde, mit Bestwert-Linie und Punkten zum Antippen. */
  function scoreChart(rounds, info) {
    const NS = 'http://www.w3.org/2000/svg';
    const W = 640, H = 150, L = 46, R = 16, T = 14, B = 26;
    const max = Math.max(1, ...rounds.map((h) => h.s || 0));
    const x = (i) => L + (rounds.length < 2 ? (W - L - R) / 2 : (i / (rounds.length - 1)) * (W - L - R));
    const y = (v) => T + (1 - v / max) * (H - T - B);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'score-chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Punkte je Runde, ${rounds.length} Runden, Bestwert ${max}`);
    const add = (tag, attrs, text) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (text != null) n.textContent = text;
      svg.append(n);
      return n;
    };
    // Grundlinie und Bestwert als ruhige Hilfslinien, beschriftet in Textfarbe
    add('line', { x1: L, y1: y(0), x2: W - R, y2: y(0), class: 'axis' });
    add('line', { x1: L, y1: y(max), x2: W - R, y2: y(max), class: 'axis' });
    add('text', { x: L - 8, y: y(0) + 4, class: 'tick', 'text-anchor': 'end' }, '0');
    add('text', { x: L - 8, y: y(max) + 4, class: 'tick', 'text-anchor': 'end' }, num(max));
    add('text', { x: L, y: H - 6, class: 'tick' }, niceDate(rounds[0].d));
    if (rounds.length > 1) add('text', { x: W - R, y: H - 6, class: 'tick', 'text-anchor': 'end' }, niceDate(rounds[rounds.length - 1].d));
    if (rounds.length > 1) add('polyline', { points: rounds.map((h, i) => `${x(i).toFixed(1)},${y(h.s || 0).toFixed(1)}`).join(' '), class: 'line' });
    rounds.forEach((h, i) => {
      const dot = add('circle', { cx: x(i), cy: y(h.s || 0), r: rounds.length > 40 ? 3 : 4.5, class: 'dot', tabindex: 0 });
      const label = `${niceDate(h.d)} · ${['', 'Leicht', 'Mittel', 'Schwer'][h.l] ?? ''} · ${num(h.s || 0)} Punkte · ${h.st || 0} Sterne${h.n ? ` · ${h.n} ${info.kpi}` : ''}`;
      dot.append(Object.assign(document.createElementNS(NS, 'title'), { textContent: label }));
      const show = () => { info.out.textContent = label; };
      dot.addEventListener('mouseenter', show);
      dot.addEventListener('focus', show);
    });
    return svg;
  }

  /**
   * Tagesdiagramm über die letzten zwölf Wochen: Balken (Runden) oder Linie mit Punkten (Schnitt).
   * Beide Diagramme haben dieselbe Zeitachse und stehen untereinander – so braucht keines zwei Skalen.
   */
  function dayChart(list, { title, value, bars, unit, onPick }) {
    const NS = 'http://www.w3.org/2000/svg';
    const W = 640, H = 140, L = 46, R = 16, T = 14, B = 26;
    const played = list.filter((d) => d.rounds > 0);
    const max = Math.max(1, ...played.map(value));
    const step = (W - L - R) / list.length;
    const x = (i) => L + (i + 0.5) * step;
    const y = (v) => T + (1 - v / max) * (H - T - B);
    const out = el('p', { className: 'status', textContent: 'Mit der Maus auf einen Tag zeigen.' });
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'score-chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${title}, letzte zwölf Wochen, höchster Wert ${max}`);
    const add = (tag, attrs, text) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (text != null) n.textContent = text;
      svg.append(n);
      return n;
    };
    add('line', { x1: L, y1: y(0), x2: W - R, y2: y(0), class: 'axis' });
    add('line', { x1: L, y1: y(max), x2: W - R, y2: y(max), class: 'axis' });
    add('text', { x: L - 8, y: y(0) + 4, class: 'tick', 'text-anchor': 'end' }, '0');
    add('text', { x: L - 8, y: y(max) + 4, class: 'tick', 'text-anchor': 'end' }, num(max));
    add('text', { x: L, y: H - 6, class: 'tick' }, niceDate(list[0].date));
    add('text', { x: W - R, y: H - 6, class: 'tick', 'text-anchor': 'end' }, niceDate(list[list.length - 1].date));
    const pts = list.map((d, i) => ({ d, i })).filter((q) => q.d.rounds > 0);
    if (!bars && pts.length > 1) add('polyline', { points: pts.map((q) => `${x(q.i).toFixed(1)},${y(value(q.d)).toFixed(1)}`).join(' '), class: 'line', pathLength: 1 });
    for (const q of pts) {
      const v = value(q.d);
      const label = `${niceDate(q.d.date)}: ${unit(v)}`;
      const mark = bars
        ? add('rect', { x: x(q.i) - Math.max(1.5, step * 0.32), y: y(v), width: Math.max(3, step * 0.64), height: Math.max(2, y(0) - y(v)), rx: 2, class: 'bar', tabindex: 0 })
        : add('circle', { cx: x(q.i), cy: y(v), r: 4.5, class: 'dot', tabindex: 0 });
      mark.append(Object.assign(document.createElementNS(NS, 'title'), { textContent: label }));
      const show = () => { out.textContent = label; };
      mark.addEventListener('mouseenter', show);
      mark.addEventListener('focus', show);
      if (onPick) {
        mark.style.cursor = 'pointer';
        mark.addEventListener('click', () => onPick(q.d.date));
        mark.addEventListener('keydown', (e) => { if (e.key === 'Enter') onPick(q.d.date); });
        if (q.d.date === openDay) mark.classList.add('sel');
      }
    }
    return el('figure', { className: 'day-chart' }, el('figcaption', { textContent: title }), svg, out);
  }

  /** Aufgeklappte Übung: Kennzahlen, Verlaufskurve und die letzten Runden als Liste. */
  function gameDetail(g) {
    const kpi = g.game.kpi ?? 'Aktionen';
    const out = el('p', { className: 'status', textContent: 'Mit der Maus auf einen Punkt zeigen: die Runde im Einzelnen.' });
    const facts = [
      ['Runden', num(g.rounds.length)],
      ['Bestwert', num(g.best)],
      ['Erste 5 Runden', g.first == null ? '–' : `Ø ${num(g.first)}`],
      ['Letzte 5 Runden', g.recent == null ? '–' : `Ø ${num(g.recent)}`],
      ['Verbesserung', g.gain == null ? 'ab 6 Runden' : `${g.gain > 0 ? '+' : ''}${g.gain} %`, g.gain == null ? '' : g.gain > 0 ? 'ok' : g.gain < 0 ? 'bad' : ''],
      ...(g.game.kpi ? [[`Meiste ${kpi}`, g.bestHits == null ? '–' : num(g.bestHits)], [`Ø ${kpi} letzte 5`, g.avgHits == null ? '–' : num(g.avgHits)]] : []),
    ];
    const tiles = el('ul', { className: 'cam-stats tiles' }, ...facts.map(([k, v, cls]) => el('li', { className: cls ?? '' }, el('span', { textContent: k }), el('b', { textContent: v }))));
    const last = [...g.rounds].reverse().slice(0, 12);
    const table = el('table', { className: 'rounds' },
      el('tr', {}, ...['Datum', 'Stufe', 'Punkte', 'Sterne', ...(g.game.kpi ? [kpi] : [])].map((t) => el('th', { textContent: t }))),
      ...last.map((h) => el('tr', {},
        el('td', { textContent: niceDate(h.d) }), el('td', { textContent: ['', 'Leicht', 'Mittel', 'Schwer'][h.l] ?? '' }),
        el('td', { textContent: num(h.s || 0) }), el('td', { textContent: '★'.repeat(h.st || 0) || '–' }), ...(g.game.kpi ? [el('td', { textContent: h.n ? num(h.n) : '–' })] : []))));
    return el('div', { className: 'game-detail' }, tiles, scoreChart(g.rounds, { kpi, out }), out,
      el('div', { className: 'table-wrap' }, table),
      g.rounds.length > 12 ? el('p', { className: 'note', textContent: `Die Liste zeigt die letzten 12 von ${g.rounds.length} Runden; die Kurve zeigt alle.` }) : '');
  }

  let openDay = null; // in der Auswertung ausgewählter Tag (JJJJ-MM-TT)
  let dayFor = null;  // für welchen Spieler die Auswahl gilt

  /** Tag auswählen (Kalender, Diagramm, Blättern) und hinscrollen. */
  function pickDay(key) {
    openDay = key;
    renderHistory();
    $('#day-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /** Veränderung gegenüber dem Schnitt der Tage davor als kleines Schild (▲ 12 % / ▼ 8 %). */
  const delta = (now, before) => {
    if (before == null || !before) return '';
    const pct = Math.round(((now - before) / before) * 100);
    if (Math.abs(pct) < 3) return el('small', { className: 'delta same', textContent: '= wie sonst' });
    return el('small', { className: `delta ${pct > 0 ? 'up' : 'down'}`, textContent: `${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)} %` });
  };
  const LEVEL = ['', 'Leicht', 'Mittel', 'Schwer'];
  const duration = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} min` : `${Math.round(s)} s`);

  /** Die Tagesansicht: Was war an openDay los? */
  function renderDay(p) {
    const box = $('#day-detail');
    if (!openDay) { box.hidden = true; return; }
    const r = dayReport(p, games, openDay);
    const t = r.totals, c = r.compare;
    const nav = (key, txt, cls) => Object.assign(el('button', { type: 'button', className: `ghost day-nav ${cls}`, textContent: txt, disabled: !key }), { onclick: () => key && pickDay(key) });
    const head = el('header', { className: 'day-head' },
      nav(r.prev, '‹ Tag davor', 'prev'),
      el('div', {}, el('h4', { textContent: niceDate(openDay) }),
        el('span', { className: 'muted', textContent: t.rounds ? (c ? (c.days === 1 ? 'Vergleich mit dem Trainingstag davor' : `Vergleich: Schnitt der ${c.days} Trainingstage davor`) : 'Erster Trainingstag') : 'An diesem Tag wurde nicht gespielt.' })),
      nav(r.next, 'Tag danach ›', 'next'));
    if (!t.rounds) { box.replaceChildren(head); box.hidden = false; return; }
    // Kennzahlen des Tages mit Vergleich
    const tile = (label, value, now, before) => el('li', {}, el('span', { textContent: label }), el('b', { textContent: value }), c ? delta(now, before) : '');
    const tiles = el('ul', { className: 'cam-stats tiles day-tiles' },
      tile('Runden', num(t.rounds), t.rounds, c?.rounds),
      tile('Minuten', num(t.minutes), t.minutes, c?.minutes),
      tile('Punkte zusammen', num(t.points), t.points, c?.points),
      tile('Ø Punkte je Runde', num(t.avg), t.avg, c?.avg),
      tile('Sterne', num(t.stars), t.stars, c?.stars),
      ...(t.hits ? [tile('Wechsel und Treffer', num(t.hits), t.hits, c?.hits)] : []),
      ...(t.touches ? [tile('Ballkontakte', num(t.touches), t.touches, c?.touches)] : []),
      el('li', {}, el('span', { textContent: 'Rekorde' }), el('b', { textContent: t.records ? num(t.records) : '–' })));
    // Höhepunkte: Rekorde, erstes Mal, volle Sterne, Abzeichen
    const hi = [];
    for (const x of r.rounds.filter((x) => x.record)) hi.push(['rec', 'Rekord', `${x.name} (${LEVEL[x.level] ?? ''}): ${num(x.score)} Punkte, vorher ${num(x.prevBest)}`]);
    for (const g of r.perGame.filter((g) => g.first)) hi.push(['new', 'Neu', `${g.name} zum ersten Mal gespielt`]);
    for (const g of r.perGame.filter((g) => g.stars >= 3)) hi.push(['star', '★★★', `${g.name}: volle Sterne`]);
    for (const b of r.badges) hi.push(['badge', 'Abzeichen', `${b.name} – ${b.desc}`]);
    const highlights = hi.length
      ? el('ul', { className: 'day-highlights' }, ...hi.map(([k, tag, txt]) => el('li', { className: k }, el('span', { className: 'tag', textContent: tag }), el('span', { textContent: txt }))))
      : el('p', { className: 'muted', textContent: 'Kein Rekord an diesem Tag – aber jede Runde zählt.' });
    // Je Übung
    const gameTable = el('table', { className: 'mini-table' },
      el('tr', {}, ...['Übung', 'Runden', 'Beste Runde', 'Ø', 'Sterne'].map((x) => el('th', { textContent: x }))),
      ...r.perGame.map((g) => el('tr', {}, el('td', { textContent: g.name + (g.record ? ' 🏆' : '') }), el('td', { textContent: num(g.rounds) }),
        el('td', { textContent: num(g.best) }), el('td', { textContent: num(g.avg) }), el('td', { textContent: '★'.repeat(g.stars) || '–' }))));
    // Alle Runden der Reihe nach, mit Balken
    const top = Math.max(1, ...r.rounds.map((x) => x.score));
    const roundTable = el('table', { className: 'mini-table day-rounds' },
      el('tr', {}, ...['#', 'Übung', 'Stufe', 'Punkte', 'Sterne', 'Wechsel/Treffer', 'Ballkontakte', 'Dauer', 'gegen sonst'].map((x) => el('th', { textContent: x }))),
      ...r.rounds.map((x) => el('tr', { className: x.record ? 'record' : '' },
        el('td', { textContent: String(x.i) }),
        el('td', { textContent: x.name + (x.record ? ' 🏆' : x.first ? ' · neu' : '') }),
        el('td', { textContent: LEVEL[x.level] ?? '' }),
        el('td', { className: 'bar-cell' }, el('i', { style: `--w:${Math.round((x.score / top) * 100)}` }), el('span', { textContent: num(x.score) })),
        el('td', { textContent: '★'.repeat(x.stars) || '–' }),
        el('td', { textContent: x.hits ? num(x.hits) : '–' }),
        el('td', { textContent: x.touches ? num(x.touches) : '–' }),
        el('td', { textContent: duration(x.seconds) }),
        el('td', {}, x.vsAvg == null ? '–' : delta(x.score, x.score / (1 + x.vsAvg / 100))))));
    box.replaceChildren(head, tiles,
      el('h5', { textContent: 'Höhepunkte' }), highlights,
      el('h5', { textContent: 'Übungen an diesem Tag' }), el('div', { className: 'table-wrap' }, gameTable),
      el('h5', { textContent: 'Alle Runden der Reihe nach' }), el('div', { className: 'table-wrap' }, roundTable),
      el('p', { className: 'note', textContent: '„gegen sonst“: Punkte der Runde gegenüber dem Schnitt aller früheren Runden dieser Übung. Rekord = mehr Punkte als je zuvor auf dieser Stufe.' }));
    box.hidden = false;
  }

  /** Verlauf und Auswertung des aktiven Spielers: Kennzahlen, Trainingstage, je Übung der Verlauf. */
  function renderHistory() {
    const p = app.profile;
    const a = analyze(p, games);
    const t = a.totals;
    // Ohne Auswahl (oder nach Spielerwechsel) zeigt die Tagesansicht den letzten Trainingstag
    if (dayFor !== p.id) { dayFor = p.id; openDay = t.lastDay; }
    $('#history-title').textContent = `${p.name}: ${rankOf(p.xp).name}, ${num(p.xp)} Punkte`;
    // Wochenbericht: die letzten sieben Tage gegen die sieben davor
    const w = weekReport(p, categories);
    const trend = (x, y) => (x > y ? ' ▲' : x < y ? ' ▼' : '');
    const report = $('#week-report') ?? $('#stat-tiles').insertAdjacentElement('beforebegin', el('div', { id: 'week-report', className: 'week-report' }));
    report.replaceChildren(
      el('h4', { textContent: 'Diese Woche' }),
      el('ul', { className: 'cam-stats tiles' }, ...[
        ['Trainingstage', w.now.days, w.before.days], ['Minuten', w.now.minutes, w.before.minutes],
        ['Runden', w.now.rounds, w.before.rounds], ['Neue Sterne', w.now.stars, w.before.stars],
      ].map(([k, v, before]) => el('li', { title: `Woche davor: ${num(before)}` }, el('span', { textContent: k }), el('b', { textContent: num(v) + trend(v, before) })))),
      el('p', { className: 'note', textContent: [
        w.strong ? `Am meisten gespielt: „${w.strong.name}“.` : '',
        w.weak && w.now.rounds ? `Kaum gespielt: „${w.weak.name}“.` : '',
        w.tip,
      ].filter(Boolean).join(' ') }));

    $('#stat-tiles').replaceChildren(...[
      ['Trainingstage', num(t.days)],
      ['Tage in Folge', num(t.streak)],
      ['Runden', num(t.rounds)],
      ['Minuten gespielt', num(t.minutes)],
      ['Ø Punkte je Runde', t.rounds ? num(t.avgScore) : '–'],
      ['Sterne', num(t.stars)],
      ['Wechsel und Treffer', t.hits ? num(t.hits) : '–'],
      ['Ballkontakte', t.touches ? num(t.touches) : '–'],
      ['Schnellster Ball', t.topSpeed ? `${String(t.topSpeed).replace('.', ',')} km/h` : '–'],
      ['Längste Serie', t.maxMult > 1 ? `x${t.maxMult}` : '–'],
      ['Zuletzt gespielt', t.lastDay ? niceDate(t.lastDay) : '–'],
    ].map(([k, v]) => {
      const b = el('b', { textContent: v });
      // reine Zahlen zählen beim Öffnen des Reiters hoch
      const n = Number(String(v).replace(/\./g, ''));
      if (/^[\d.]+$/.test(String(v)) && n > 0) b.dataset.count = String(n);
      return el('li', {}, el('span', { textContent: k }), b);
    }));

    // Kalender: die letzten drei Monate als Monatsblätter, Woche von Montag bis Sonntag
    const cal = $('#calendar');
    cal.setAttribute('aria-label', `Trainingstage der letzten drei Monate: ${t.days} Tage insgesamt`);
    const loc = document.documentElement.lang === 'en' ? 'en-GB' : 'de-DE';
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const weekdays = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(loc, { weekday: 'short' }).replace('.', '').slice(0, 2));
    const months = [2, 1, 0].map((back) => new Date(now.getFullYear(), now.getMonth() - back, 1));
    cal.replaceChildren(...months.map((first, mi) => {
      const y = first.getFullYear(), m = first.getMonth();
      const count = new Date(y, m + 1, 0).getDate();
      const lead = (first.getDay() + 6) % 7; // leere Felder vor dem 1. (Woche beginnt Montag)
      const played = Object.keys(a.days).filter((k) => k.startsWith(`${y}-${pad(m + 1)}-`)).length;
      const cells = [...Array(lead)].map(() => el('span', { className: 'cal-gap' }));
      for (let day = 1; day <= count; day++) {
        const key = `${y}-${pad(m + 1)}-${pad(day)}`;
        const d = a.days[key];
        const future = key > todayKey;
        const rounds = d?.rounds ?? 0;
        const level = future ? 'f' : rounds >= 6 ? 3 : rounds >= 3 ? 2 : rounds >= 1 || d?.free ? 1 : 0;
        const label = future ? '' : rounds
          ? `${niceDate(key)}: ${rounds} ${rounds === 1 ? 'Runde' : 'Runden'}, ${d.minutes} Minuten, Ø ${num(d.avg)} Punkte je Runde, ${d.stars} Sterne${d.hits ? `, ${num(d.hits)} Wechsel und Treffer` : ''}`
          : d?.free ? `${niceDate(key)}: freies Spiel, ${d.minutes} Minuten` : `${niceDate(key)}: nicht gespielt`;
        const cell = el('i', { className: `c${level}${key === todayKey ? ' today' : ''}${key === openDay ? ' sel' : ''}`, title: label, textContent: String(day) });
        if (!future) {
          cell.onmouseenter = () => { $('#calendar-info').textContent = label; };
          cell.tabIndex = 0;
          cell.setAttribute('role', 'button');
          cell.setAttribute('aria-pressed', String(key === openDay));
          cell.onclick = () => pickDay(key);
          cell.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickDay(key); } };
        }
        cells.push(cell);
      }
      return Object.assign(el('div', { className: 'cal-month' },
        el('div', { className: 'cal-title' },
          el('b', { textContent: first.toLocaleDateString(loc, { month: 'long', year: 'numeric' }) }),
          el('span', { textContent: played ? `${played} ${played === 1 ? 'Tag' : 'Tage'}` : '' })),
        el('div', { className: 'cal-grid' }, ...weekdays.map((w) => el('span', { className: 'cal-wd', textContent: w })), ...cells)),
      { style: `--i:${mi}` });
    }));

    renderDay(p);

    // Zwei Diagramme über dieselben zwölf Wochen: Runden je Tag und Ø Punkte je Runde an dem Tag
    const dayList = a.weeks.flat().filter((d) => !d.future);
    $('#day-charts').replaceChildren(...(t.rounds ? [
      dayChart(dayList, { title: 'Runden je Tag', value: (d) => d.rounds, bars: true, unit: (v) => `${v} ${v === 1 ? 'Runde' : 'Runden'}`, onPick: pickDay }),
      dayChart(dayList, { title: 'Ø Punkte je Runde, je Tag', value: (d) => d.avg, bars: false, unit: (v) => `Ø ${num(v)} Punkte`, onPick: pickDay }),
    ] : []));

    // Übungen: eine Zeile je Übung, aufklappbar
    const list = $('#history');
    if (!a.perGame.length) { list.replaceChildren(el('p', { className: 'muted', textContent: 'Noch keine Übung gespielt.' })); return; }
    const head = el('div', { className: 'game-row head' }, ...['Übung', 'Runden', 'Bestwert', 'Ø letzte 5', 'Verbesserung'].map((x) => el('span', { textContent: x })));
    list.replaceChildren(head, ...a.perGame.map((g) => {
      const gain = g.gain == null ? '–' : `${g.gain > 0 ? '+' : ''}${g.gain} %`;
      const row = el('button', { className: 'game-row', type: 'button' },
        el('span', { textContent: g.game.name }), el('span', { textContent: num(g.rounds.length) }), el('span', { textContent: num(g.best) }),
        el('span', { textContent: g.recent == null ? '–' : num(g.recent) }),
        el('span', { textContent: gain, className: g.gain > 0 ? 'up' : g.gain < 0 ? 'down' : '' }));
      const open = openGame === g.game.id;
      row.setAttribute('aria-expanded', String(open));
      row.onclick = () => { openGame = open ? null : g.game.id; renderHistory(); };
      return el('div', { className: 'game-item' }, row, open ? gameDetail(g) : '');
    }));
  }

  $('#btn-reset-scores').onclick = () => {
    if (!confirm(`Alle Bestwerte von ${app.profile.name} löschen? Rang und Abzeichen bleiben.`)) return;
    app.profile.highscores = {};
    saveConfig();
  };

  // Spielstände sichern und laden
  $('#btn-export').onclick = () => {
    const data = JSON.stringify({ app: BRAND.name, saved: new Date().toISOString(), current: config.current, profiles: config.profiles }, null, 2);
    const link = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([data], { type: 'application/json' })),
      download: `skill-academy-spielstaende-${new Date().toISOString().slice(0, 10)}.json`,
    });
    link.click();
    URL.revokeObjectURL(link.href);
  };
  $('#btn-import').onclick = () => $('#import-file').click();
  $('#import-file').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.profiles) || !data.profiles.length) throw new Error('keine Spieler in der Datei');
      const names = data.profiles.map((p) => p.name).join(', ');
      if (!confirm(`Sicherung laden? Die jetzigen Spieler werden ersetzt durch: ${names}`)) return;
      config.profiles = data.profiles.map(completeProfile);
      config.current = config.profiles.some((p) => p.id === data.current) ? data.current : config.profiles[0].id;
      saveConfig();
      refreshSetup();
      app.menu();
      setMessage();
    } catch (err) {
      setMessage(`Die Sicherung konnte nicht geladen werden (${err.message}).`);
    }
  };

  // Spieler
  $('#restore-go2').onclick = async () => {
    const name = $('#restore-name2').value.trim();
    if (!name) return $('#restore-name2').focus();
    try {
      const p = await restorePlayer($('#restore-code2').value, name);
      $('#restore-code2').value = '';
      $('#restore-name2').value = '';
      setMessage(`${p.name} ist wieder da – mit allen Punkten und Abzeichen.`);
    } catch (err) {
      setMessage(err.status === 404 ? 'Diesen Code gibt es nicht – bitte genau abschreiben.' : err.status ? err.message : 'Der Server ist gerade nicht erreichbar.');
    }
  };

  $('#btn-add-player').onclick = () => {
    const name = $('#new-player').value.trim();
    if (!name) return;
    const p = newProfile(name);
    const years = Math.round(Number($('#new-age').value));
    if (years >= 3 && years <= 99) p.birthYear = new Date().getFullYear() - years;
    config.profiles.push(p);
    config.current = p.id;
    $('#new-player').value = '';
    $('#new-age').value = '';
    saveConfig();
    refreshSetup();
    app.menu();
  };

  // Eigenes Training
  $('#custom-seconds').onchange = (e) => {
    config.custom = { ids: config.custom?.ids ?? [], seconds: Number(e.target.value) };
    saveConfig();
  };

  // ---------- Freunde ----------
  const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
  /** Eine Zeile: links wer/was, rechts Knöpfe. */
  const item = (title, sub, ...acts) => el('div', { className: 'share-item' },
    el('div', { className: 'who' }, typeof title === 'string' ? el('b', { textContent: title }) : title, el('span', { textContent: sub })),
    el('div', { className: 'acts' }, ...acts));
  const button = (text, onclick, cls = '') => Object.assign(el('button', { type: 'button', textContent: text, className: cls }), { onclick });

  let shares = null; // zuletzt geholte eigene Links (null = noch nicht geladen)
  let sharesFor = null;
  async function loadShares() {
    const p = app.profile;
    sharesFor = p.id;
    if (!p.cloud) { shares = []; renderShares(); return; }
    try { shares = await listShares(p); } catch { shares = null; }
    if (sharesFor === p.id) renderShares();
  }

  function renderShares() {
    const p = app.profile;
    $('#share-who').textContent = p.name;
    if (shares == null) {
      $('#share-list').replaceChildren(el('p', { className: 'muted', textContent: p.cloud ? 'Der Server ist gerade nicht erreichbar.' : '' }));
      return;
    }
    $('#share-list').replaceChildren(...shares.map((sh, i) => {
      const url = shareUrl(sh.id);
      const label = p.shareLabels?.[sh.id] || `Link ${i + 1}`;
      const sub = `${plural(sh.devices, 'Gerät hat', 'Geräte haben')} Zugang · ${plural(sh.week, 'hat', 'haben')} in den letzten 7 Tagen nachgeschaut`;
      const qr = el('div', { className: 'share-qr', hidden: true });
      const row = item(label, sub,
        ...(navigator.share ? [button('Teilen', () => navigator.share({ title: 'Hockey Akademie', text: `${p.name} teilt Punkte und Rekorde mit dir:`, url }).catch(() => {}), 'primary')] : []),
        button('Link kopieren', async (e) => {
          try { await navigator.clipboard.writeText(url); e.target.textContent = 'Kopiert ✓'; } catch { qr.hidden = false; }
        }),
        button('QR-Code', () => {
          if (!qr.childElementCount) { qr.innerHTML = qrSvg(url); qr.append(el('code', { textContent: url })); }
          qr.hidden = !qr.hidden;
        }),
        button('Ausschalten', async () => {
          if (!confirm(`„${label}“ ausschalten? Wer diesen Link hat, sieht danach nichts mehr. Das lässt sich nicht rückgängig machen – für neue Freunde einfach einen neuen Link erstellen.`)) return;
          try { await deleteShare(p, sh.id); saveConfig(); await loadShares(); } catch { setMessage('Der Server ist gerade nicht erreichbar – bitte gleich nochmal.'); }
        }, 'danger'));
      row.append(qr);
      return row;
    }));
  }

  /** Freunde des aktiven Spielers mit dem zuletzt geholten Stand. */
  function renderFriends() {
    const p = app.profile;
    $('#friend-list').replaceChildren(...(p.friends ?? []).map((id) => {
      const c = friendCache(id);
      const name = p.friendNames?.[id];
      const remove = button('Entfernen', () => { removeFriend(p, id); saveConfig(); renderFriends(); });
      if (c?.gone) {
        const row = item(name || 'Freund', 'Teilt nicht mehr mit dir – der Link wurde ausgeschaltet.', remove);
        row.classList.add('gone');
        return row;
      }
      const v = c?.view;
      const sub = v ? `${rankOf(v.xp).name} · ${num(v.xp)} Punkte · ${plural(v.stars, 'Stern', 'Sterne')} · ${plural(v.badges.length, 'Abzeichen', 'Abzeichen')}` : 'Wird geladen …';
      if (name) return item(name, sub, remove);
      // Nach dem Zurückholen mit dem Code: Links sind da, die Namen nicht (die lagen nur auf dem alten Gerät)
      const input = Object.assign(el('input', { type: 'text', maxLength: 14, placeholder: 'Wer ist das? Name eintragen' }), {});
      input.setAttribute('aria-label', 'Name des Freundes');
      input.onchange = () => { const n = input.value.trim(); if (!n) return; p.friendNames = { ...p.friendNames, [id]: n }; saveConfig(); renderFriends(); };
      return item(input, sub, remove);
    }));
  }

  /** Einmal frisch vom Server holen (beim Öffnen des Reiters). */
  async function loadFriends() {
    renderFriends();
    if (await refreshFriends(app.profile)) renderFriends();
  }

  $('#btn-share-new').onclick = async () => {
    const p = app.profile;
    const b = $('#btn-share-new');
    b.disabled = true;
    try {
      await createShare(p, $('#share-label').value.trim());
      $('#share-label').value = '';
      saveConfig();
      renderPlayers(); // falls der Spieler dabei erst seinen Code bekommen hat
      await loadShares();
    } catch (err) {
      setMessage(err.status === 400 ? err.message : 'Der Server ist gerade nicht erreichbar – bitte gleich nochmal.');
    }
    b.disabled = false;
  };

  $('#btn-friend-add').onclick = async () => {
    const id = parseShare($('#friend-link').value);
    const name = $('#friend-name').value.trim();
    if (!id) { setMessage('Das ist kein Link zum Teilen – bitte den ganzen Link einfügen, so wie du ihn bekommen hast.'); return $('#friend-link').focus(); }
    if (!name) return $('#friend-name').focus();
    try {
      const got = await fetchFriend(id);
      if (got.gone) { setMessage('Dieser Link wurde ausgeschaltet – dein Freund teilt ihn nicht mehr.'); return; }
    } catch { setMessage('Der Server ist gerade nicht erreichbar – bitte gleich nochmal.'); return; }
    addFriend(app.profile, id, name);
    $('#friend-link').value = '';
    $('#friend-name').value = '';
    saveConfig();
    renderFriends();
    setMessage(`${name} ist jetzt in deinen Ranglisten.`);
  };

  return {
    render() {
      renderPlayers();
      renderCustom();
      renderHistory();
      if (sharesFor !== app.profile.id || shares == null) loadShares(); else renderShares();
      renderFriends();
    },
    /** Reiter „Spieler“ geöffnet: Zählung und Stände der Freunde frisch holen. */
    refreshOnline() { loadShares(); loadFriends(); },
    /** Geöffneter Link ?freund=…: Feld vorausfüllen, nach dem Namen fragen. */
    offerFriend(id) {
      $('#friend-link').value = shareUrl(id);
      const card = $('#friends-card');
      card.scrollIntoView({ block: 'center' });
      card.classList.add('highlight');
      setTimeout(() => card.classList.remove('highlight'), 2400);
      $('#friend-name').focus();
    },
  };
}

/** Karte mit dem Spieler-Code als PNG herunterladen (entsteht nur im Browser, nichts geht an den Server). */
async function downloadCodeCard(p) {
  const W = 1200, H = 675;
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = c.getContext('2d');
  await document.fonts?.load?.('700 40px Fredoka').catch(() => {});
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0b2a78'); g.addColorStop(1, '#06102e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(24, 24, W - 48, H - 48, 36); ctx.stroke();
  const logo = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'assets/logo.svg'; });
  if (logo) ctx.drawImage(logo, 70, 62, 150, 150);
  const font = (w, s) => `${w} ${s}px Fredoka, system-ui, sans-serif`;
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
  ctx.font = font(700, 54); ctx.fillText('TC Blau-Weiss', 250, 110);
  ctx.fillStyle = '#9fc0ff'; ctx.fillText(tr('Hockey Akademie'), 250, 170);
  ctx.textAlign = 'center'; ctx.fillStyle = '#dbe6ff';
  ctx.font = font(500, 36); ctx.fillText(tr('Spieler-Code von {}').replace('{}', p.name), W / 2, 300);
  ctx.fillStyle = '#fff'; ctx.font = font(700, 150);
  ctx.fillText(formatCode(p.cloud), W / 2, 420);
  ctx.fillStyle = '#dbe6ff'; ctx.font = font(400, 28);
  ctx.fillText(tr('Mit diesem Code holst du Punkte und Abzeichen zurück:'), W / 2, 540);
  ctx.fillText(tr('hockeyakademie.com · „Ich habe schon einen Code“'), W / 2, 584);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `hockey-code-${p.cloud}.png` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
