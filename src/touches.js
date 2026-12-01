/**
 * Ballkontakte zählen: Jede Vorhand und Rückhand ändert die Richtung des Balls deutlich. Gezählt wird
 * ein Kontakt, wenn der rollende Ball die Richtung stark wechselt (mehr als etwa 70 Grad) oder ein
 * ruhender Ball angeschoben wird. Kleines Zittern der Kamera und langsames Rollen zählen nicht.
 * Einheiten: Feldeinheiten (das Feld ist 1000 hoch) und Sekunden.
 */
const MOVING = 140;        // ab diesem Tempo hat der Ball eine Richtung
const STILL = 60;          // darunter liegt er (fast) still
const PUSH = 260;          // so schnell muss ein ruhender Ball werden, damit es ein Anschieben ist
const TURN = Math.cos((70 * Math.PI) / 180);
const COOL = 0.14;         // Mindestabstand zweier Kontakte (Sekunden)

export class TouchCounter {
  constructor() {
    this.count = 0;
    this.reset();
  }

  reset() {
    this.trail = [];       // letzte Positionen { x, y, t }
    this.t = 0;
    this.v = { x: 0, y: 0 };
    this.dir = null;       // letzte sichere Richtung (Einheitsvektor)
    this.still = 0;        // wie lange der Ball schon ruhig liegt
    this.cool = 0;
    this.fromRest = false;
  }

  /** Liefert true, wenn in diesem Bild ein Ballkontakt erkannt wurde. */
  update(dt, ball) {
    if (!ball?.visible || !(dt > 0)) { this.reset(); return false; }
    this.cool = Math.max(0, this.cool - dt);
    // Tempo aus dem Weg der letzten etwa 0,1 Sekunden: Zittern der Kamera hebt sich dabei auf
    this.t += dt;
    this.trail.push({ x: ball.x, y: ball.y, t: this.t });
    while (this.trail.length > 2 && this.t - this.trail[1].t >= 0.1) this.trail.shift();
    const a = this.trail[0];
    const span = this.t - a.t;
    if (span <= 0) return false;
    this.v.x = (ball.x - a.x) / span;
    this.v.y = (ball.y - a.y) / span;
    const speed = Math.hypot(this.v.x, this.v.y);
    let hit = false;
    if (speed < STILL) {
      this.still += dt;
      if (this.still > 0.25) this.fromRest = false;
      if (this.still > 0.25) this.dir = null; // liegt: die alte Richtung gilt nicht mehr
    } else if (speed >= MOVING) {
      const dir = { x: this.v.x / speed, y: this.v.y / speed };
      if (this.still > 0.2) { this.fromRest = true; this.rolling = 0; } // setzt sich aus dem Stand in Bewegung
      this.rolling = (this.rolling || 0) + dt;
      if (this.fromRest && this.rolling > 0.3) this.fromRest = false; // nur langsam angerollt: kein Kontakt
      if (this.fromRest) {
        if (speed >= PUSH) { hit = true; this.fromRest = false; } // ruhender Ball angeschoben
      } else if (this.dir && dir.x * this.dir.x + dir.y * this.dir.y < TURN) hit = true;
      if (!this.dir || hit) this.dir = dir;
      else { this.dir.x += (dir.x - this.dir.x) * 0.3; this.dir.y += (dir.y - this.dir.y) * 0.3; const n = Math.hypot(this.dir.x, this.dir.y) || 1; this.dir.x /= n; this.dir.y /= n; }
      this.still = 0;
    }
    if (hit && this.cool > 0) hit = false;
    if (hit) { this.count++; this.cool = COOL; }
    return hit;
  }
}
