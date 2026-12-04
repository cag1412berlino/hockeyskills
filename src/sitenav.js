// Gemeinsame Navigation für die Unterseiten (Alle Spiele, Statistik, Impressum, Datenschutz).
// Die Leiste steht fest im HTML jeder Seite (zwischen <!-- nav:start --> und <!-- nav:end -->),
// damit beim Laden nichts springt. Erzeugt wird sie aus NAV mit:  node tools/sitenav.js
// tests/sitenav.test.js prüft, dass sie auf allen Seiten gleich ist und zur Startseite passt.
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

/** HTML der Leiste; current = Beschriftung des Punkts, der hervorgehoben wird (oder null). */
export function navHtml(current = null) {
  const links = NAV.map(([label, href]) => (label === current
    ? `<a href="${href}" class="active" aria-current="page">${label}</a>`
    : `<a href="${href}">${label}</a>`)).join('\n      ');
  return `<nav class="w-nav site-nav scrolled" aria-label="Navigation">
    <a class="w-nav-brand" href="./?home"><img class="w-nav-logo" src="assets/logo.svg" alt="" width="34" height="34">TC Blau-Weiss Hockey Akademie</a>
    <button type="button" class="burger w-burger" aria-expanded="false" aria-controls="w-nav-links" aria-label="Menü"><span></span><span></span><span></span></button>
    <div class="w-nav-links" id="w-nav-links">
      ${links}
    </div>
    <div class="lang-switch" role="group" aria-label="Sprache"><button type="button" data-lang="de" title="Deutsch">DE</button><button type="button" data-lang="en" title="English">EN</button></div>
  </nav>`;
}

/** Macht die Leiste der Seite lebendig: Menü-Knopf fürs Handy und Sprachumschalter. */
export function initSiteNav() {
  const nav = document.querySelector('.site-nav');
  if (!nav) return null;
  const burger = nav.querySelector('.w-burger');
  const set = (on) => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', String(on)); };
  burger.onclick = () => set(burger.getAttribute('aria-expanded') !== 'true');
  nav.querySelector('.w-nav-links').addEventListener('click', () => set(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  // Logo neben dem Schriftzug: auf den Unterseiten immer (sie haben oben kein großes Logo,
  // nur die Startseite blendet es erst beim Scrollen ein) – steht deshalb schon im HTML ("scrolled")
  for (const b of nav.querySelectorAll('.lang-switch button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    b.onclick = () => { if (b.dataset.lang !== lang) setLang(b.dataset.lang); };
  }
  return nav;
}
