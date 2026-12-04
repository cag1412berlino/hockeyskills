import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { allCategories, allGames } from '../src/games/index.js';
import { INFO, AREAS } from '../src/gamesinfo.js';
import EN from '../src/lang/en.js';

// Seite „Spiele“ (spiele.html): Jedes Spiel braucht Erklärung, Video und Standbild – auch auf Englisch.
test('Seite Spiele: jedes Spiel hat Text, Übungsziel, Video und Standbild', () => {
  for (const g of allGames) {
    assert.ok(INFO[g.id]?.text && INFO[g.id]?.skill, `Text fehlt für ${g.id} (src/gamesinfo.js)`);
    for (const ext of ['mp4', 'webp']) assert.ok(existsSync(new URL(`../assets/spiele/${g.id}.${ext}`, import.meta.url)), `${g.id}.${ext} fehlt – node tools/spielvideos.cjs ${g.id}`);
    assert.ok(EN[INFO[g.id].text] && EN[INFO[g.id].skill], `englischer Text fehlt für ${g.id}`);
  }
  for (const c of allCategories) assert.ok(AREAS[c.id] && EN[AREAS[c.id]], `Bereich ${c.id} ohne Untertitel`);
  assert.deepEqual(Object.keys(INFO).sort(), allGames.map((g) => g.id).sort(), 'Texte für Spiele, die es nicht mehr gibt');
});
