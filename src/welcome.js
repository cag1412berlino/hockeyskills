// Begrüßungsseite vor der App: was die Skill Academy ist, wie sie funktioniert, und die Bitte, den
// Förderverein mit einer Spende zu unterstützen. Die Spendenangaben stehen in data/spende.json;
// aus dem PayPal-Link entsteht der QR-Code fürs Handy.
import { qrSvg } from './qr.js';

const SEEN = 'skill-academy-begruesst';
/**
 * Richtet die Begrüßungsseite ein. howto ist die Steuerung der Erklär-Animation, steps ihre Texte.
 * Liefert open(), um die Seite später wieder zu zeigen.
 */
export function initWelcome({ categories, logo, howto, steps }) {
  const root = document.querySelector('#welcome');
  const $ = (q) => root.querySelector(q);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const close = () => {
    root.hidden = true;
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* ohne Speicher erscheint sie eben wieder */ }
  };
  const open = () => { root.hidden = false; root.scrollTop = 0; onScroll(); };
  for (const b of root.querySelectorAll('.w-enter')) b.onclick = close;

  // ----- Navigation: Sprungmarken scrollen innerhalb der Seite, der aktuelle Abschnitt ist markiert
  const nav = $('.w-nav');
  const links = [...root.querySelectorAll('a[href^="#w-"]')];
  const film = $('.w-film');
  const scrollTo = (top) => root.scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
  for (const a of links) {
    a.onclick = (e) => {
      e.preventDefault();
      const target = root.querySelector(a.getAttribute('href'));
      scrollTo(target === $('#w-top') ? 0 : target.offsetTop - (target === film ? 0 : nav.offsetHeight));
    };
  }

  // ----- Scroll-Film: Der Abschnitt bleibt stehen, die Animation läuft mit dem Scrollen Schritt für Schritt
  const list = $('#w-steps');
  const items = steps.map((s, i) => {
    const li = document.createElement('li');
    const b = Object.assign(document.createElement('button'), { type: 'button' });
    // die Erklärzeile steckt in einer inneren Hülle, damit sie sich weich auf- und zuklappen lässt
    const sub = document.createElement('span');
    sub.append(Object.assign(document.createElement('i'), { textContent: s.sub }));
    b.append(Object.assign(document.createElement('b'), { textContent: s.title }), sub);
    b.onclick = () => (pinned() ? scrollTo(film.offsetTop + ((i + 0.08) / steps.length) * (film.offsetHeight - root.clientHeight)) : howto.go(i));
    li.append(b);
    return li;
  });
  list.replaceChildren(...items);
  const mark = (i) => items.forEach((li, n) => { li.classList.toggle('on', n === i); li.classList.toggle('done', n < i); });
  // Ohne Bewegung (Systemeinstellung) oder auf sehr niedrigen Bildschirmen: kein Anpinnen, die Animation läuft von selbst
  const pinned = () => !calm && root.clientHeight >= 560;

  const total = categories.reduce((n, c) => n + c.games.length, 0);
  $('#w-count').textContent = `${total} Übungen in ${categories.length} Schwerpunkten.`;

  let queued = false;
  function onScroll() {
    queued = false;
    if (root.hidden) return;
    const y = root.scrollTop, vh = root.clientHeight;
    nav.classList.toggle('solid', y > 24);
    // Bild im Kopf zoomt beim Scrollen langsam auf den Platz
    const hero = $('.w-hero');
    if (!calm) hero.style.setProperty('--zoom', Math.min(1, y / hero.offsetHeight).toFixed(3));
    // Film
    film.classList.toggle('static', !pinned());
    if (pinned()) {
      const p = Math.max(0, Math.min(1, (y - film.offsetTop) / Math.max(1, film.offsetHeight - vh)));
      howto.drive(p);
      mark(Math.min(steps.length - 1, Math.floor(p * steps.length)));
      film.style.setProperty('--p', p.toFixed(4));
    } else {
      howto.release();
    }
    // aktueller Abschnitt in der Navigation
    const line = y + nav.offsetHeight + vh * 0.35;
    let current = null;
    for (const a of nav.querySelectorAll('a[href^="#w-"]')) {
      const t = root.querySelector(a.getAttribute('href'));
      if (t.offsetTop <= line) current = a;
    }
    for (const a of nav.querySelectorAll('a')) a.toggleAttribute('aria-current', a === current && a.getAttribute('href') !== '#w-top');
  }
  root.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);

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
    try {
      $('#w-qr-code').innerHTML = qrSvg(d.paypal);
      $('#w-qr').hidden = false;
    } catch { /* Link zu lang für den QR-Code: dann nur der Knopf */ }
  }).catch(() => {});

  let seen = false;
  try { seen = sessionStorage.getItem(SEEN) === '1'; } catch { /* egal */ }
  if (!seen && !/[?&#](app|sim)\b/.test(location.search + location.hash)) open();
  return { open, mark: (i) => { if (!pinned()) mark(i); } };
}
