// Abzeichen freigeschaltet – wie ein neues Level: Das Feld wird dunkel, Strahlen drehen sich, das
// Abzeichen schlägt groß ein und EXPLODIERT: weißer Blitz, Druckwellen, Funken und Sterne fliegen
// nach allen Seiten, das Bild wackelt, dazu Knall, Fanfare und Konfetti. Name und Beschreibung
// erscheinen. Jedes Abzeichen 3,4 Sekunden, mehrere nacheinander.
import { text, title, star, Confetti } from './ui.js';
import { pauseLight } from './colorguard.js';
import { badgeArt } from './badgeart.js';

const PER = 3.4;     // Sekunden je Abzeichen
const IMPACT = 0.45; // wann das Abzeichen einschlägt
const COLORS = ['#ffffff', '#2a63d4', '#9fc0ff', '#e3b54a', '#ffe08a'];

export class UnlockShow {
  constructor(app, badges, delay = 0.6) {
    this.app = app;
    this.badges = (badges ?? []).slice(0, 3);
    // wann jedes Abzeichen einschlägt (Szenenzeit); cue() setzt es passend zur Ansage
    this.cues = this.badges.map((_, i) => delay + i * PER);
    this.lens = this.badges.map(() => PER); // wie lange jedes Abzeichen stehen bleibt
    this.shown = -1;
    this.boomed = -1;
    this.sparks = [];
  }

  /** Die Show wartet, bis die Ansage sie mit cue() startet. */
  wait() { this.cues = this.cues.map(() => Infinity); }

  /** Abzeichen i jetzt zeigen (time = Szenenzeit). */
  cue(i, time) { if (i < this.cues.length) { this.cues[i] = time; this.lens[i] = Infinity; } }

  /** Abzeichen i darf gehen: Die Ansage ist fertig (mindestens PER Sekunden, dann kurz ausblenden). */
  release(i, time) { if (i < this.lens.length) this.lens[i] = Math.max(PER, time - this.cues[i] + 0.35); }

  /** Dauer je Abzeichen in Sekunden. */
  static get PER() { return PER; }

  /** Welches Abzeichen gerade läuft und seit wann – oder null. */
  current(time) {
    for (let i = this.badges.length - 1; i >= 0; i--) {
      const lt = time - this.cues[i];
      if (lt >= 0 && lt < this.lens[i]) return { i, lt, len: this.lens[i] };
    }
    return null;
  }

  /** Läuft die Show (zu Zeitpunkt time der Szene)? */
  active(time) { return !!this.current(time); }

  /** Funken und Sterne vom Mittelpunkt aus in alle Richtungen. */
  explode(cx, cy) {
    this.sparks = Array.from({ length: 90 }, (_, k) => {
      const ang = (k / 90) * Math.PI * 2 + Math.random() * 0.2;
      const speed = 500 + Math.random() * 1100;
      return {
        x: cx, y: cy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
        size: 8 + Math.random() * 18, star: k % 3 === 0, spin: (Math.random() - 0.5) * 10, rot: 0,
        color: COLORS[k % COLORS.length], life: 1.1 + Math.random() * 0.7,
      };
    });
  }

  /** Zeichnet die Show; liefert true, solange sie läuft. */
  draw(ctx, time, field) {
    const now = this.current(time);
    if (!now) return false;
    const { i, lt, len } = now;
    const b = this.badges[i];
    const { w, h } = field;
    const cx = w / 2, cy = h * 0.42;
    if (this.shown !== i) {
      this.shown = i;
      this.app.sound.unlock?.();
      this.party = new Confetti(w, COLORS, 140);
      this.sparks = [];
    }
    if (this.boomed !== i && lt >= IMPACT) {
      this.boomed = i;
      this.app.sound.boom?.();
      this.explode(cx, cy);
    }
    const since = lt - IMPACT; // Zeit seit dem Einschlag (negativ = noch im Anflug)
    const fadeOut = Math.min(1, Math.max(0, (len - lt) / 0.35));
    const a = Math.min(Math.min(1, lt / 0.25), fadeOut);
    // Wackeln nach dem Einschlag
    const shake = since > 0 && since < 0.5 ? 22 * (1 - since / 0.5) : 0;
    ctx.save();
    if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    pauseLight(() => {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(3,7,20,0.86)';
      ctx.fillRect(-40, -40, w + 80, h + 80);
      // drehende Strahlen hinter dem Abzeichen
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.4);
      const ray = since > 0 ? 1 + Math.max(0, 0.6 - since) : 0.6;
      for (let k = 0; k < 16; k++) {
        ctx.rotate(Math.PI / 8);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-60 * ray, -900 * ray);
        ctx.lineTo(60 * ray, -900 * ray);
        ctx.closePath();
        ctx.fillStyle = k % 2 ? 'rgba(90,134,242,0.22)' : 'rgba(255,255,255,0.10)';
        ctx.fill();
      }
      ctx.restore();
      // Druckwellen: drei helle Ringe laufen nach außen
      if (since > 0 && since < 1.2) {
        for (let r = 0; r < 3; r++) {
          const s = since - r * 0.12;
          if (s <= 0 || s > 0.9) continue;
          ctx.save();
          ctx.globalAlpha = a * (1 - s / 0.9);
          ctx.beginPath();
          ctx.arc(cx, cy, 120 + s * 1300, 0, Math.PI * 2);
          ctx.lineWidth = 34 * (1 - s / 0.9) + 4;
          ctx.strokeStyle = r === 1 ? '#9fc0ff' : '#ffffff';
          ctx.stroke();
          ctx.restore();
        }
      }
      // Funken und Sterne
      for (const p of this.sparks) {
        if (since <= 0 || since > p.life) continue;
        const k = 1 - since / p.life;
        const drag = (1 - Math.exp(-since * 2.4)) / 2.4; // werden langsamer
        const x = p.x + p.vx * drag, y = p.y + p.vy * drag + 260 * since * since;
        ctx.save();
        ctx.globalAlpha = a * Math.min(1, k * 1.6);
        if (p.star) star(ctx, x, y, p.size * (0.6 + k * 0.6), p.color, since * p.spin);
        else {
          ctx.beginPath();
          ctx.arc(x, y, p.size * 0.35 * (0.4 + k), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
        ctx.restore();
      }
      // Einschlag: von riesig und gedreht auf normal, federt nach
      ctx.save();
      ctx.globalAlpha = a;
      const p = Math.min(1, lt / IMPACT);
      const ease = p < 1 ? 1 + (1 - p) * 2.2 : 1 + Math.sin(since * 14) * 0.08 * Math.exp(-since * 4);
      const size = 460 * ease;
      ctx.translate(cx, cy);
      ctx.rotate((1 - p) * -0.6);
      const img = badgeArt(b.id, true);
      if (img) ctx.drawImage(img, -size / 2, -size / 2, size, size);
      else {
        ctx.beginPath(); ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2); ctx.fillStyle = 'hsl(222 85% 40%)'; ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke();
        text(ctx, b.sym, 0, 4, size * 0.22, '#fff', 'center', 0, 700);
      }
      ctx.restore();
      // weißer Blitz im Moment des Einschlags
      if (since > 0 && since < 0.3) {
        ctx.save();
        ctx.globalAlpha = 0.85 * (1 - since / 0.3) * a;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-40, -40, w + 80, h + 80);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = a * Math.min(1, Math.max(0, (lt - 0.35) / 0.3));
      text(ctx, 'NEUES ABZEICHEN!', w / 2, h * 0.1, 46, '#9fc0ff', 'center', 0, 700);
      title(ctx, b.name, w / 2, h * 0.78, 84, '#ffffff');
      text(ctx, b.desc, w / 2, h * 0.87, 30, '#dbe6ff', 'center', 0, 500);
      if (this.app.practice?.()) text(ctx, 'Übungsmodus – nur zum Ausprobieren, wird nicht gespeichert', w / 2, h * 0.92, 24, '#9fc0ff', 'center', 0, 500);
      ctx.restore();
    });
    ctx.restore();
    if (this.party) { this.party.update(1 / 60); this.party.draw(ctx); }
    return true;
  }
}
