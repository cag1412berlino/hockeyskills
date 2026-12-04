import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NAV } from '../src/sitenav.js';

// Überall dieselbe Navigation: Die Leiste der Startseite (index.html) und die der Unterseiten
// (src/sitenav.js) haben dieselben Punkte in derselben Reihenfolge, und jede Unterseite bindet sie ein.
test('Navigation: Startseite und Unterseiten haben dieselben Punkte', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const block = html.match(/<div class="w-nav-links" id="w-nav-links">([\s\S]*?)<\/div>/)[1];
  const labels = [...block.matchAll(/>([^<>]+)<\/(?:a|button)>/g)].map((m) => m[1].trim());
  assert.deepEqual(labels, NAV.map(([label]) => label));
  for (const page of ['spiele.html', 'statistik.html', 'impressum.html', 'datenschutz.html']) {
    assert.match(readFileSync(new URL(`../${page}`, import.meta.url), 'utf8'), /mountSiteNav\(/, `${page} ohne gemeinsame Navigation`);
  }
});
