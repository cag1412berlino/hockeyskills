// Begrüßungsseite vor der App: was die Skill Academy ist, wie sie funktioniert, und die Bitte, den
// Förderverein mit einer Spende zu unterstützen. Die Spendenangaben stehen in data/spende.json;
// aus dem PayPal-Link entsteht der QR-Code fürs Handy.
import { qrSvg } from './qr.js';

const SEEN = 'skill-academy-begruesst';
// ein Satz je Schwerpunkt, worum es dort geht
const ABOUT = {
  treffen: 'Ziele treffen, Hindernissen ausweichen, Fängern entkommen.',
  fuehren: 'Den Ball eng führen: Linie, Slalom, Rennen, Draht, Acht, Lichtkegel, Formen.',
  wechsel: 'Vorhand und Rückhand im schnellen Wechsel, auch im Takt.',
  stoppen: 'Den Ball sofort stoppen und genau zum Liegen bringen.',
  tricks: 'Umspielbewegungen nachmachen: Zieher, Umlaufen, Rückzieher.',
  bande: 'Pässe über die Bande: zielen, annehmen, Passhärte dosieren.',
};

/** Richtet die Begrüßungsseite ein. Liefert open(), um sie später wieder zu zeigen. */
export function initWelcome({ categories, logo }) {
  const root = document.querySelector('#welcome');
  const $ = (q) => root.querySelector(q);
  const close = () => {
    root.hidden = true;
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* ohne Speicher erscheint sie eben wieder */ }
  };
  const open = () => { root.hidden = false; root.scrollTop = 0; };
  for (const b of root.querySelectorAll('.w-enter')) b.onclick = close;
  root.querySelector('.w-link').onclick = (e) => {
    e.preventDefault();
    $('#w-spende').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  // Schwerpunkte mit der tatsächlichen Zahl der Übungen
  const total = categories.reduce((n, c) => n + c.games.length, 0);
  $('#w-count').textContent = `${total} Übungen in ${categories.length} Schwerpunkten`;
  $('#w-areas').replaceChildren(...categories.flatMap((c) => [
    Object.assign(document.createElement('dt'), { textContent: c.name }),
    Object.assign(document.createElement('dd'), { textContent: `${ABOUT[c.id] ?? ''} ${c.games.length === 1 ? 'Eine Übung.' : `${c.games.length} Übungen.`}`.trim() }),
  ]));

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
  return open;
}
