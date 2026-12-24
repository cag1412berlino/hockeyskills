import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAV } from '../src/sitenav.js';
import { PAGES, block } from '../tools/sitenav.js';

const read = (page) => readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');

// Überall dieselbe Navigation: Die Leiste der Startseite (index.html) und die der Unterseiten haben
// dieselben Punkte in derselben Reihenfolge, und jede Unterseite hat sie fest im HTML (springt nicht).
test('Navigation: Startseite und Unterseiten haben dieselben Punkte', () => {
  const block0 = read('index.html').match(/<div class="w-nav-links" id="w-nav-links">([\s\S]*?)<\/div>/)[1];
  const labels = [...block0.matchAll(/>([^<>]+)<\/(?:a|button)>/g)].map((m) => m[1].trim());
  assert.deepEqual(labels, NAV.map(([label]) => label));
  // die Leiste in der App selbst (Spielen, Einrichten, Spieler …)
  const app = read('index.html').match(/<div class="w-nav-links" id="app-tabs"[^>]*>([\s\S]*?)<\/div>/)[1];
  // in der App nur die App-Bereiche (Website-Punkte gibt es auf der Startseite)
  assert.deepEqual([...app.matchAll(/>([^<>]+)<\/(?:a|button)>/g)].map((m) => m[1].trim()), ['Spielen', 'Einrichten', 'Training', 'Spieler', 'Einstellungen', 'Hilfe']);
  for (const [page, current] of Object.entries(PAGES)) {
    assert.ok(read(page).includes(block(current)), `${page}: Leiste veraltet – node tools/sitenav.js`);
    assert.match(read(page), /initSiteNav\(\)/, `${page}: initSiteNav() fehlt`);
  }
});
