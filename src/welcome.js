// Begrüßungsseite vor der App: was die Hockey Akademie ist, wie sie funktioniert, und die Bitte, den
// Förderverein mit einer Spende zu unterstützen. Die Spendenangaben stehen in data/spende.json;
// aus dem PayPal-Link entsteht der QR-Code fürs Handy.
import { qrSvg } from './qr.js';
import { API } from './cloud.js';
import { english } from './i18n.js';
import { allCategories } from './games/index.js';

const SEEN = 'skill-academy-begruesst';
const HERE = 'hockeyskills.home'; // Startseite ist gerade offen (nach dem Neuladen wieder zeigen)
/** Richtet die Begrüßungsseite ein. Liefert open(), um sie später wieder zu zeigen. */
export function initWelcome({ logo, stats = null, goto = null, friend = null }) {
  const root = document.querySelector('#welcome');
  const $ = (q) => root.querySelector(q);
  const close = () => {
    root.hidden = true;
    try { sessionStorage.setItem(SEEN, '1'); sessionStorage.removeItem(HERE); } catch { /* ohne Speicher erscheint sie eben wieder */ }
  };
  /** Zahlen des aktuellen Spielers (falls er schon gespielt hat). */
  const showStats = () => {
    const s = stats?.();
    const list = $('#w-stats');
    list.hidden = !s;
    if (!s) return;
    $('#w-stats-text').textContent = `Ein Beispiel: So steht es bei ${s.name} nach ein paar Wochen Training. Kalender, Verlauf und jede einzelne Übung stehen in der App unter „Spieler“.`;
    list.replaceChildren(...s.tiles.map(([k, v]) => {
      const li = document.createElement('li');
      li.append(Object.assign(document.createElement('span'), { textContent: k }), Object.assign(document.createElement('b'), { textContent: v }));
      return li;
    }));
  };
  const open = () => {
    root.hidden = false; root.scrollTop = 0; showStats();
    try { sessionStorage.setItem(HERE, '1'); } catch { /* egal */ }
  };
  for (const b of root.querySelectorAll('.w-enter')) b.onclick = () => { close(); if (b.dataset.open) goto?.(b.dataset.open); };
  root.querySelector('.w-link').onclick = (e) => {
    e.preventDefault();
    $('#w-spende').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  // die tatsächliche Zahl der Spiele (alle Bereiche, auch „Über Bande“ und „Zu zweit“)
  const total = allCategories.reduce((n, c) => n + c.games.length, 0);
  $('#w-count').textContent = `${total} Spiele in ${allCategories.length} Bereichen.`;

  initGames(root);
  // Logo oben in der Leiste, sobald Logo und Name des Kopfbereichs aus dem Bild gescrollt sind
  const nav = $('.w-nav'), head = $('.w-hero h1');
  if (nav && head && typeof IntersectionObserver === 'function') {
    new IntersectionObserver(([e]) => nav.classList.toggle('scrolled', !e.isIntersecting && e.boundingClientRect.top < 100), { rootMargin: '-80px 0px 0px 0px' }).observe(head);
  }
  initLive(root);

  logo?.then?.((src) => { if (src) { $('.w-logo').src = src; $('.w-logo').hidden = false; } });

  // Spendenangaben: Knopf und QR-Code erscheinen erst, wenn ein Link eingetragen ist
  fetch('data/spende.json').then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return;
    if (d.foerderverein) $('#w-verein').textContent = d.foerderverein;
    if (d.hinweis) { $('#w-hinweis').textContent = d.hinweis; $('#w-hinweis').hidden = false; }
    if (!/^https:\/\//.test(d.paypal || '')) return;
    $('#w-paypal').href = d.paypal;
    $('#w-pay').hidden = false;
    $('#w-pending').hidden = true;
    if (/^assets\/[\w.-]+$/.test(d.qr || '')) {
      // eigener QR-Code des Vereins (mit Logo) als Bild
      $('#w-qr-code').replaceChildren(Object.assign(new Image(), { src: d.qr, alt: 'QR-Code: mit PayPal an den Förderverein spenden', width: 746, height: 746 }));
      $('#w-qr').hidden = false;
      return;
    }
    try {
      $('#w-qr-code').innerHTML = qrSvg(d.paypal);
      $('#w-qr').hidden = false;
    } catch { /* Link zu lang für den QR-Code: dann nur der Knopf */ }
  }).catch(() => {});

  // Links der Unterseiten (src/sitenav.js): ./?home = Startseite, ./?open=setup = Bereich der App
  const q = new URLSearchParams(location.search);
  const AREAS = ['try', 'start', 'setup', 'players', 'settings', 'help'];
  const wanted = { home: q.has('home'), open: AREAS.includes(q.get('open')) ? q.get('open') : null, friend: q.get('freund') };
  // Link eines Freundes (?freund=…): gleich zu „Spieler“, dort fragt die App nach seinem Namen
  if (wanted.friend) wanted.open = 'players';
  if (wanted.home || q.has('open') || q.has('freund')) {
    q.delete('home'); q.delete('open'); q.delete('freund');
    history.replaceState(null, '', location.pathname + (q.size ? `?${q}` : '') + location.hash);
  }
  let seen = false, back = null, here = false;
  try {
    seen = sessionStorage.getItem(SEEN) === '1';
    here = sessionStorage.getItem(HERE) === '1';
    back = JSON.parse(sessionStorage.getItem('hockeyskills.back') ?? 'null'); // nach einem Sprachwechsel
    sessionStorage.removeItem('hockeyskills.back');
  } catch { /* egal */ }
  if (back) {
    // gleiche Stelle wie vor dem Sprachwechsel
    if (back.welcome) open();
    const y = back.scroll ?? 0;
    requestAnimationFrame(() => (back.welcome ? root.scrollTo(0, y) : window.scrollTo(0, y)));
  } else if (wanted.open) {
    // von einer Unterseite: gleich in den gewünschten Bereich der App (nach dem Start der App)
    close();
    setTimeout(() => { goto?.(wanted.open); if (wanted.friend) friend?.(wanted.friend); }, 0);
  } else if (wanted.home || ((here || !seen) && !/[?&#](app|sim)\b/.test(location.search + location.hash))) {
    open();
    if (location.hash.length > 1) requestAnimationFrame(() => root.querySelector(location.hash)?.scrollIntoView());
  }
  return open;
}

/**
 * Abschnitt „Spiele“: große Zahlen, „Zusammen spielen“ mit Video und alle Spiele als Kachelwand.
 * Jede Kachel führt zur Seite spiele.html; am Computer läuft beim Drüberfahren das Video.
 */
function initGames(root) {
  const grid = root.querySelector('#w-games-grid');
  if (!grid) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const games = allCategories.flatMap((c) => c.games.map((g) => ({ g, c })));
  const together = games.filter(({ g }) => g.pair || g.id === 'bandduell');
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const fact = (n, label) => el('li', {}, el('b', { textContent: String(n) }), el('span', { textContent: label }));
  root.querySelector('#w-games-facts').replaceChildren(
    fact(games.length, 'Spiele'),
    fact(allCategories.length, 'Bereiche – vom Dribbeln bis zum Passen'),
    fact(together.length, 'Spiele zum Zusammenspielen'),
    fact(3, 'Stufen in jedem Spiel – von leicht bis schwer'),
  );
  root.querySelector('#w-together-list').replaceChildren(...together.map(({ g }) => el('li', { textContent: g.name })), el('li', { textContent: 'Duell' }));

  grid.replaceChildren(...games.map(({ g, c }, i) => {
    const a = el('a', { href: `spiele.html#${g.id}` },
      el('img', { src: `assets/spiele/${g.id}.webp`, alt: '', loading: 'lazy', decoding: 'async', width: 960, height: 540 }),
      el('span', { textContent: g.name }));
    a.style.setProperty('--h', c.hue);
    if (!calm && matchMedia('(hover: hover)').matches) {
      a.addEventListener('mouseenter', () => {
        let v = a.querySelector('video');
        if (!v) {
          v = el('video', { muted: true, loop: true, playsInline: true, src: `assets/spiele/${g.id}.mp4` });
          v.setAttribute('aria-hidden', 'true');
          a.insertBefore(v, a.querySelector('span'));
        }
        v.play().catch(() => {});
      });
      a.addEventListener('mouseleave', () => a.querySelector('video')?.pause());
    }
    const li = el('li', {}, a);
    li.style.setProperty('--i', i);
    return li;
  }));

  // Einblenden und das Video „Zusammen spielen“ nur, wenn der Abschnitt zu sehen ist
  const video = root.querySelector('#w-together-video');
  if (typeof IntersectionObserver !== 'function') { grid.classList.add('in'); return; }
  new IntersectionObserver((entries, obs) => {
    if (entries.some((e) => e.isIntersecting)) { grid.classList.add('in'); obs.disconnect(); }
  }, { threshold: 0.1 }).observe(grid);
  new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (calm) continue;
      if (e.isIntersecting) { if (!video.src) video.src = 'assets/spiele/pairballons.mp4'; video.play().catch(() => {}); } else video.pause();
    }
  }, { threshold: 0.5 }).observe(video);
}

/**
 * Was gerade gespielt wird – heute und bisher insgesamt, vom Server (anonym, ohne Namen).
 * Die Zahlen zählen hoch, sobald man hinscrollt, und kommen jede Minute neu. Ist der Server nicht
 * erreichbar, bleibt der Abschnitt einfach versteckt.
 */
function initLive(root) {
  const box = root.querySelector('#w-live');
  if (!box || typeof fetch !== 'function') return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (n) => Math.round(n).toLocaleString(english ? 'en' : 'de');
  const shown = new Map(); // Element -> angezeigte Zahl
  let seen = false, data = null;

  const count = (el, to) => {
    const from = shown.get(el) ?? 0;
    shown.set(el, to);
    if (from === to) return;
    if (from) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    if (calm) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = from ? 800 : 1600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = fmt(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const paint = () => {
    if (!data || !seen) return;
    for (const el of box.querySelectorAll('[data-live]')) {
      const [group, key] = el.dataset.live.split('.');
      const g = data[group] ?? {};
      count(el, key === 'minutes' ? (g.seconds ?? 0) / 60 : g[key] ?? 0);
    }
  };
  const load = async () => {
    if (data && (root.hidden || document.hidden)) return; // nur neu laden, wenn man die Seite sieht
    try {
      const res = await fetch(`${API}/stats`);
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
      if (!data?.totals) throw new Error('leer');
      data.today ??= { rounds: 0, touches: 0, seconds: 0 };
      box.hidden = false;
      paint();
    } catch {
      if (!data) box.hidden = true;
    }
  };
  if ('IntersectionObserver' in globalThis) {
    new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) { seen = true; paint(); } }, { threshold: 0.3 }).observe(box);
  } else seen = true;
  load();
  setInterval(load, 60_000);
}
