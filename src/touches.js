/**
 * Ballkontakte zählen: Jede Vorhand und Rückhand ändert die Richtung des Balls. Gezählt wird ein
 * Kontakt, wenn die Bahn des Balls einen deutlichen Knick hat – auch beim Dribbeln nach vorne, wo der
 * Ball nur schräg hin und her geht – oder wenn ein ruhender Ball angeschoben wird.
 * Kleines Zittern der Kamera, sanfte Bögen, Ausrollen und stilles Liegen zählen nicht.
 *
 * So geht es: Für einen Punkt der Bahn wird das Wegstück davor und danach verglichen (je etwa 5 cm,
 * egal wie schnell der Ball war). Knickt die Bahn dort um mehr als 25 Grad, war das ein Kontakt.
 * Über ein Wegstück statt über eine Zeit gemessen fällt Zittern kaum ins Gewicht, und auch ein Ball,
 * der vor dem Richtungswechsel fast stehen bleibt, wird erkannt. Erkannt wird der Kontakt erst, wenn
 * der Ball danach ein Stück gerollt ist – fürs Zählen egal.
 * Einheiten: Feldeinheiten (das Feld ist 1000 hoch) und Sekunden.
 */
import { cm } from './engine.js';

const SLOW = 0.4;          // braucht der Ball für ein Wegstück länger, gilt er als liegend (Sekunden)
const PUSH = 0.1;          // so schnell muss ein ruhender Ball das erste Wegstück schaffen (Anschieben)
const TURN = Math.cos((25 * Math.PI) / 180); // Knick von mehr als 25 Grad
const COOL = 0.1;          // Mindestabstand zweier Kontakte (Sekunden)
const SMOOTH = 0.03;       // Glätten gegen Zittern der Kamera (Sekunden)

export class TouchCounter {
  constructor() {
    this.count = 0;
    this.reset();
  }

  reset() {
    this.trail = [];       // letzte (geglättete) Positionen { x, y, t }
    this.t = 0;
    this.pos = null;
    this.cool = 0;
    this.armed = true;     // erst wieder zählen, wenn der Ball nach dem letzten Knick gerade lief
  }

  /** Liefert true, wenn in diesem Bild ein Ballkontakt erkannt wurde. */
  update(dt, ball) {
    if (!ball?.visible || !(dt > 0)) { this.reset(); return false; }
    this.cool = Math.max(0, this.cool - dt);
    this.t += dt;
    const k = Math.min(1, dt / (dt + SMOOTH));
    this.pos = this.pos ? { x: this.pos.x + (ball.x - this.pos.x) * k, y: this.pos.y + (ball.y - this.pos.y) * k } : { x: ball.x, y: ball.y };
    const tr = this.trail;
    tr.push({ x: this.pos.x, y: this.pos.y, t: this.t });
    while (tr.length > 2 && this.t - tr[1].t > 3 * SLOW) tr.shift();
    const now = tr[tr.length - 1];
    // Länge der Wegstücke vor und nach dem Knick: etwa 5 cm, aber nicht so kurz, dass Zittern zählt
    const step = Math.max(20, cm(5));
    const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) >= step;
    // Knickpunkt: der jüngste Punkt, der ein ganzes Wegstück hinter dem Ball liegt
    let c = tr.length - 2;
    while (c >= 0 && !far(tr[c], now)) c--;
    if (c < 0) return false;
    const mid = tr[c];
    if (now.t - mid.t > SLOW) { this.armed = true; return false; } // zu langsam: liegt oder kullert nur
    // Wegstück davor
    let b = c - 1;
    while (b >= 0 && !far(tr[b], mid)) b--;
    let hit = false;
    if (b < 0 || mid.t - tr[b].t > SLOW) {
      // davor lag der Ball: ein schnelles erstes Wegstück heißt angeschoben
      hit = now.t - mid.t <= PUSH && mid.t - tr[0].t >= 0.2;
    } else {
      const before = tr[b];
      const ax = mid.x - before.x, ay = mid.y - before.y, bx = now.x - mid.x, by = now.y - mid.y;
      const bend = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by)) < TURN;
      if (!bend) this.armed = true;
      hit = bend;
    }
    if (hit && (!this.armed || this.cool > 0)) hit = false;
    if (hit) { this.count++; this.cool = COOL; this.armed = false; }
    return hit;
  }
}
