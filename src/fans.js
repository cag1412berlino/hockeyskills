// Die Fankurve: kleine, runde Blau-Weiss-Fans schauen am unteren Feldrand über die Bande. Sie wippen
// im Takt, jubeln mit hochgerissenen Armen und Fähnchen bei Treffern, schlagen bei einem Fehler die
// Hände vors Gesicht ("Oh!") und flippen bei Rekordserien aus. Nur am Rand, klein und weißblau,
// damit sie den Ball nicht verdecken und die Kamera sie nicht mit ihm verwechselt.
import { pauseLight } from './colorguard.js';

const INK = '#1b2140';
const BLUE = '#2a63d4';

export class Fans {
  /** w, h = Feldgröße; skip = Bereiche [x0, x1], in denen keine Fans sitzen (Trainer, Hinweise). */
  constructor(w, h, skip = [[0, 300]]) {
    this.h = h;
    this.fans = [];
    const gap = 74;
    for (let x = 40; x < w - 30; x += gap) {
      if (skip.some(([a, b]) => x > a && x < b)) continue;
      this.fans.push({
        x: x + (Math.random() - 0.5) * 14,
        r: 24 + Math.random() * 6,
        phase: Math.random() * 6.28,
        white: Math.random() < 0.5,      // weißer oder blauer Fan
        flag: Math.random() < 0.35,      // hält ein Fähnchen
        jump: 0,                          // Sprunghöhe (klingt ab)
        mood: 'idle', moodT: 0,
      });
    }
    this.t = 0;
  }

  /** Jubel: stärker bei höherer Serie. Nicht alle springen gleichzeitig – wie in echt. */
  cheer(strength = 1) {
    for (const f of this.fans) {
      if (Math.random() > 0.45 + 0.2 * strength) continue;
      f.jump = Math.max(f.jump, 10 + 10 * strength * Math.random());
      f.mood = 'cheer';
      f.moodT = 0.9 + Math.random() * 0.4;
    }
  }

  /** "Oh!": Hände vors Gesicht. */
  groan() {
    for (const f of this.fans) {
      if (Math.random() > 0.7) continue;
      f.mood = 'oh';
      f.moodT = 1 + Math.random() * 0.4;
    }
  }

  /** Großer Jubel: alle springen (Rekord, Ende der Runde mit Sternen). */
  party() {
    for (const f of this.fans) { f.jump = 18 + Math.random() * 14; f.mood = 'cheer'; f.moodT = 2; }
  }

  update(dt) {
    this.t += dt;
    for (const f of this.fans) {
      f.jump = Math.max(0, f.jump - dt * 40);
      if ((f.moodT -= dt) <= 0) f.mood = 'idle';
    }
  }

  draw(ctx) {
    pauseLight(() => {
      for (const f of this.fans) this.drawFan(ctx, f);
    });
  }

  drawFan(ctx, f) {
    const { r } = f;
    const bob = Math.sin(this.t * 3 + f.phase) * 2;
    const hop = f.jump * Math.abs(Math.sin(this.t * 12 + f.phase));
    const x = f.x, y = this.h - r * 1.0 - bob - hop;
    const body = f.white ? '#f3f5fb' : BLUE;
    const cheer = f.mood === 'cheer', oh = f.mood === 'oh';
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Arme (hinter dem Körper): beim Jubeln hoch, sonst unsichtbar
    if (cheer) {
      const wave = Math.sin(this.t * 14 + f.phase) * 0.25;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * r * 0.6, y);
        ctx.lineTo(x + s * r * (1.05 + wave * s), y - r * 1.15);
        ctx.lineWidth = r * 0.3; ctx.strokeStyle = INK; ctx.stroke();
        ctx.lineWidth = r * 0.17; ctx.strokeStyle = body; ctx.stroke();
      }
      if (f.flag) {
        // Fähnchen in der rechten Hand: blau-weiß
        const hx = x + r * (1.05 - wave), hy = y - r * 1.15;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - r * 1.1);
        ctx.lineWidth = r * 0.08; ctx.strokeStyle = INK; ctx.stroke();
        const flap = Math.sin(this.t * 10 + f.phase) * r * 0.12;
        ctx.beginPath(); ctx.moveTo(hx, hy - r * 1.1); ctx.lineTo(hx + r * 0.9, hy - r * 0.95 + flap); ctx.lineTo(hx, hy - r * 0.75); ctx.closePath();
        ctx.fillStyle = BLUE; ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx, hy - r * 0.92); ctx.lineTo(hx + r * 0.9, hy - r * 0.95 + flap); ctx.lineTo(hx, hy - r * 0.75); ctx.closePath();
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.lineWidth = r * 0.05; ctx.strokeStyle = INK;
        ctx.beginPath(); ctx.moveTo(hx, hy - r * 1.1); ctx.lineTo(hx + r * 0.9, hy - r * 0.95 + flap); ctx.lineTo(hx, hy - r * 0.75); ctx.stroke();
      }
    }
    // Körper: runder Kopf-Bauch
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.lineWidth = r * 0.12;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Schal: gestreift blau-weiß
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.58, r * 0.9, r * 0.2, 0, 0, Math.PI * 2);
    ctx.clip();
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = i % 2 ? BLUE : '#ffffff';
      ctx.fillRect(x + i * r * 0.3 - r * 0.15, y + r * 0.34, r * 0.3, r * 0.5);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.58, r * 0.9, r * 0.2, 0, 0, Math.PI * 2);
    ctx.lineWidth = r * 0.07; ctx.strokeStyle = INK; ctx.stroke();
    // Gesicht
    const ink = f.white ? INK : '#ffffff';
    const ey = y - r * 0.3;
    if (oh) {
      // "Oh!": große Augen, rundes O, Hände an die Backen
      ctx.fillStyle = ink;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sx * r * 0.3, ey, r * 0.13, r * 0.17, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(x, y + r * 0.1, r * 0.11, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(x + sx * r * 0.82, y + r * 0.02, r * 0.22, r * 0.26, sx * 0.3, 0, Math.PI * 2);
        ctx.fill(); ctx.lineWidth = r * 0.08; ctx.strokeStyle = INK; ctx.stroke();
      }
    } else {
      ctx.fillStyle = ink;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        if (cheer) { ctx.lineWidth = r * 0.1; ctx.strokeStyle = ink; ctx.arc(x + s * r * 0.32, ey + r * 0.05, r * 0.14, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } // ^^ fröhlich zugekniffen
        else { ctx.ellipse(x + s * r * 0.32, ey, r * 0.1, r * 0.13, 0, 0, Math.PI * 2); ctx.fill(); }
      }
      // Mund: Lächeln oder weit offen beim Jubel
      ctx.beginPath();
      if (cheer) { ctx.arc(x, y - r * 0.02, r * 0.19, 0, Math.PI); ctx.closePath(); ctx.fill(); }
      else { ctx.lineWidth = r * 0.08; ctx.strokeStyle = ink; ctx.arc(x, y - r * 0.08, r * 0.15, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
      // Bäckchen
      ctx.fillStyle = 'rgba(255,120,150,0.5)';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * r * 0.56, y - r * 0.04, r * 0.13, r * 0.08, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
}
