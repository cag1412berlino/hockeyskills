// Begrüßungsseite vor der App: was die Skill Academy ist, wie sie funktioniert, und die Bitte, den
// Förderverein mit einer Spende zu unterstützen. Die Spendenangaben stehen in data/spende.json;
// aus dem PayPal-Link entsteht der QR-Code fürs Handy.
import { qrSvg } from './qr.js';

const SEEN = 'skill-academy-begruesst';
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

  // die tatsächliche Zahl der Übungen
  const total = categories.reduce((n, c) => n + c.games.length, 0);
  $('#w-count').textContent = `${total} Übungen in ${categories.length} Schwerpunkten.`;

  // Bild-Anleitung: Die Schritte 1 bis 3 erscheinen von selbst, sobald ihre Bilder in assets/anleitung/ liegen
  const early = {
    1: ['Webseite öffnen', 'Laptop starten und die Skill-Academy-Seite im Browser öffnen.'],
    2: ['Kamera einstecken', 'Webcam oben auf das Stativ setzen und per USB mit dem Laptop verbinden.'],
    3: ['Webcam ausrichten', 'Kamera nach unten kippen, bis die ganze Spielfläche im Bild ist. Sie steht leicht hinter der Fläche, etwa zwei Meter hoch.'],
  };
  const guide = $('#w-guide');
  for (const [n, [name, desc]] of Object.entries(early)) {
    const img = Object.assign(new Image(), { width: 1376, height: 768, alt: `Schritt ${n}: ${name}. ${desc}`.trim() });
    img.onload = () => {
      const li = Object.assign(document.createElement('li'), {});
      li.dataset.step = n;
      const h = document.createElement('h3');
      h.append(Object.assign(document.createElement('span'), { textContent: n }), name);
      li.append(img, h);
      if (desc) li.append(Object.assign(document.createElement('p'), { textContent: desc }));
      // an der richtigen Stelle einsortieren
      const after = [...guide.children].find((el) => Number(el.dataset.step) > Number(n));
      guide.insertBefore(li, after ?? null);
    };
    img.src = `assets/anleitung/schritt-${n}.webp`;
  }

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
