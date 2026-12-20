import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fieldMetersFromStick, STICKS } from '../src/setup/stick.js';

test('Schläger-Messung: Feldhöhe aus Schlägerlänge', () => {
  // Erwachsenenschläger (93 cm) über 465 Einheiten -> Feldhöhe 2 m
  assert.equal(fieldMetersFromStick({ x: 100, y: 500 }, { x: 565, y: 500 }, STICKS.adult.m), 2);
  // schräg gelegt zählt die echte Länge
  assert.equal(fieldMetersFromStick({ x: 0, y: 0 }, { x: 300, y: 400 }, 0.76), 1.52);
  // zu nah beieinander oder unsinnig
  assert.equal(fieldMetersFromStick({ x: 0, y: 0 }, { x: 10, y: 0 }, 0.93), null);
  assert.equal(fieldMetersFromStick({ x: 0, y: 0 }, { x: 50, y: 0 }, 0.93), null);
});
