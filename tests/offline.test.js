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
