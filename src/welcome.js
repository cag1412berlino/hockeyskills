// Begrüßungsseite vor der App: was die Hockey Akademie ist, wie sie funktioniert, und die Bitte, den
// Förderverein mit einer Spende zu unterstützen. Die Spendenangaben stehen in data/spende.json;
// aus dem PayPal-Link entsteht der QR-Code fürs Handy.
import { qrSvg } from './qr.js';

const SEEN = 'skill-academy-begruesst';
/** Richtet die Begrüßungsseite ein. Liefert open(), um sie später wieder zu zeigen. */
export function initWelcome({ categories, logo, stats = null, goto = null }) {
  const root = document.querySelector('#welcome');
  const $ = (q) => root.querySelector(q);
  const close = () => {
    root.hidden = true;
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* ohne Speicher erscheint sie eben wieder */ }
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
  const open = () => { root.hidden = false; root.scrollTop = 0; showStats(); };
  for (const b of root.querySelectorAll('.w-enter')) b.onclick = () => { close(); if (b.dataset.open) goto?.(b.dataset.open); };
  root.querySelector('.w-link').onclick = (e) => {
    e.preventDefault();
    $('#w-spende').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  // die tatsächliche Zahl der Übungen
  const total = categories.reduce((n, c) => n + c.games.length, 0);
  $('#w-count').textContent = `${total} Übungen in ${categories.length} Schwerpunkten.`;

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

  let seen = false;
  try { seen = sessionStorage.getItem(SEEN) === '1'; } catch { /* egal */ }
  if (!seen && !/[?&#](app|sim)\b/.test(location.search + location.hash)) open();
  return open;
}
