import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { offlineFiles } from '../tools/offline.js';

test('offline.json ist aktuell (sonst: node tools/offline.js)', () => {
  const saved = JSON.parse(readFileSync(new URL('../offline.json', import.meta.url), 'utf8'));
  const now = offlineFiles();
  const missing = now.files.filter((f) => !saved.files.includes(f));
  const gone = saved.files.filter((f) => !now.files.includes(f));
  assert.deepEqual({ missing, gone }, { missing: [], gone: [] }, 'Dateiliste veraltet – node tools/offline.js ausführen');
  assert.ok(Math.abs(now.bytes - saved.bytes) < now.bytes * 0.15, 'Größe hat sich stark geändert – node tools/offline.js ausführen');
});

test('Offline: nur die Stimme der gewählten Sprache, Größe je Datei für das Nachladen', async () => {
  const { forLang } = await import('../src/offline.js');
  const saved = JSON.parse(readFileSync(new URL('../offline.json', import.meta.url), 'utf8'));
  assert.equal(saved.sizes.length, saved.files.length);
  assert.ok(forLang('assets/stimme/achter-d3ee45ae.mp3', 'de') && !forLang('assets/stimme/achter-d3ee45ae.mp3', 'en'));
  assert.ok(forLang('assets/stimme/en/x.mp3', 'en') && !forLang('assets/stimme/en/x.mp3', 'de'));
  assert.ok(forLang('src/app.js', 'en') && forLang('assets/malbilder/ballon.webp', 'de'));
  const de = saved.files.reduce((n, f, i) => n + (forLang(f, 'de') ? saved.sizes[i] : 0), 0);
  assert.ok(de < saved.bytes * 0.85, 'deutsch braucht deutlich weniger als alles');
});
