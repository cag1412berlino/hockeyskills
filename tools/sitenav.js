// Schreibt die gemeinsame Navigation (src/sitenav.js) fest in alle Unterseiten, zwischen
// <!-- nav:start --> und <!-- nav:end --> (fehlen die Marken, kommt sie gleich nach <body>).
// Nach jeder Änderung an NAV einmal laufen lassen:  node tools/sitenav.js
import { readFileSync, writeFileSync } from 'node:fs';
import { navHtml } from '../src/sitenav.js';

/** Unterseiten und welcher Punkt dort hervorgehoben ist. */
export const PAGES = { 'spiele.html': 'Alle Spiele', 'statistik.html': null, 'impressum.html': null, 'datenschutz.html': null };

export const block = (current) => `<!-- nav:start – erzeugt von tools/sitenav.js, nicht von Hand ändern -->\n  ${navHtml(current)}\n  <!-- nav:end -->`;

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [page, current] of Object.entries(PAGES)) {
    const file = new URL(`../${page}`, import.meta.url);
    let html = readFileSync(file, 'utf8');
    html = /<!-- nav:start[\s\S]*?<!-- nav:end -->/.test(html)
      ? html.replace(/<!-- nav:start[\s\S]*?<!-- nav:end -->/, block(current))
      : html.replace(/<body>\n/, `<body>\n  ${block(current)}\n`);
    writeFileSync(file, html);
    console.log(page);
  }
}
