// Gemeinsame Navigation für die Unterseiten (Alle Spiele, Statistik, Impressum, Datenschutz).
// Sie sieht genau aus wie die Leiste auf der Startseite (index.html, #welcome .w-nav) und hat
// dieselben Punkte in derselben Reihenfolge – tests/sitenav.test.js passt darauf auf.
// Punkte, die in der App landen, führen auf ./?open=… (die Startseite öffnet dann den Bereich).
import { lang, setLang } from './i18n.js';

/** [Beschriftung, Ziel] – wie auf der Startseite. */
export const NAV = [
  ['Startseite', './?home'],
  ['Alle Spiele', 'spiele.html'],
  ['Schnellstart', './?open=try'],
  ['Spielen', './?open=start'],
  ['Einrichten', './?open=setup'],
  ['Spieler', './?open=players'],
  ['Einstellungen', './?open=settings'],
  ['Hilfe', './?open=help'],
  ['Spenden', './?home#w-spende'],
];

/** Setzt die Leiste oben in die Seite. current = Beschriftung des Punkts, der hervorgehoben wird (oder null). */
export function mountSiteNav(current = null) {
  const nav = document.createElement('nav');
  nav.className = 'w-nav site-nav';
  nav.setAttribute('aria-label', 'Navigation');
  const brand = Object.assign(document.createElement('a'), { className: 'w-nav-brand', href: './?home', textContent: 'TC Blau-Weiss Hockey Akademie' });
  const burger = Object.assign(document.createElement('button'), { type: 'button', className: 'burger w-burger' });
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-controls', 'w-nav-links');
  burger.setAttribute('aria-label', 'Menü');
  burger.append(...[0, 1, 2].map(() => document.createElement('span')));
  const links = Object.assign(document.createElement('div'), { className: 'w-nav-links', id: 'w-nav-links' });
  links.append(...NAV.map(([label, href]) => {
    const a = Object.assign(document.createElement('a'), { href, textContent: label });
    if (label === current) { a.className = 'active'; a.setAttribute('aria-current', 'page'); }
    return a;
  }));
  const sw = Object.assign(document.createElement('div'), { className: 'lang-switch' });
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'Sprache');
  for (const [l, title] of [['de', 'Deutsch'], ['en', 'English']]) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: l.toUpperCase(), title });
    b.setAttribute('aria-pressed', String(l === lang));
    b.onclick = () => { if (l !== lang) setLang(l); };
    sw.append(b);
  }
  nav.append(brand, burger, links, sw);
  document.body.prepend(nav);

  // Menü-Knopf fürs Handy
  const set = (on) => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', String(on)); };
  burger.onclick = () => set(burger.getAttribute('aria-expanded') !== 'true');
  links.addEventListener('click', () => set(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  return nav;
}
