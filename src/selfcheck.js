// Die App prüft selbst, wie ihre Bilder bei euch ankommen: Über Beamer, Boden und Licht sieht für die
// Kamera manches anders aus als auf dem Bildschirm – Robins Hautton etwa wie ein gelber Ball.
//
// 1. Selbst-Check beim Einrichten (decide): Testbilder zeigen, messen, daraus Modus und Robin wählen.
//    Dabei wird auch der Boden angeschaut (floorStats, floorAdvice): hell, dunkel, Farbstich?
// 2. Störstellen im Spiel (Distractors): Liegt ein ballfarbener Fleck still, malt die App die Stelle kurz
//    grau („Blinzeltest“). Verschwindet der Fleck, war er gemalt und kein Ball – die Stelle bleibt dann
//    eine Weile grau. Bleibt er, ist es ein echter Ball und alles bleibt, wie es ist.

/**
 * Sucht Störstellen. Alle Angaben in Feld-Einheiten, Zeiten in Sekunden.
 * step() bekommt in jedem Kamerabild alle runden Flecken in Ballfarbe; gray() sagt, wo grau zu malen ist.
 */
export class Distractors {
  // lost: so lange darf ein Fleck zwischendurch fehlen (Störstellen flackern oft – die Kamera sieht sie
  // nur in jedem zweiten Bild); max: so viele graue Stellen gleichzeitig (bunte Bilder haben mehrere)
  constructor({ still = 1.2, probe = 0.5, keep = 120, near = 40, radius = 60, max = 12, lost = 0.8 } = {}) {
    Object.assign(this, { still, probe, keep, near, radius, max, lost });
    this.latency = 0.15; // bis ein gemaltes Bild bei der Kamera ankommt (wird von außen gesetzt)
    this.spots = [];
  }

  reset() { this.spots = []; }

  /** Nächstes Kamerabild. list: [{x, y}] in Feld-Einheiten. Liefert neu gefundene Störstellen. */
  step(t, list) {
    const fresh = [];
    for (const s of this.spots) s.hit = false;
    for (const c of list) {
      // nächstgelegene Stelle in der Nähe (gemessen ab dem Ort, an dem der Fleck zuerst lag)
      let best = null, bd = Infinity;
      for (const s of this.spots) {
        const d = Math.hypot(c.x - s.x, c.y - s.y);
        if (d < (s.state === 'gray' ? s.r : this.near) && d < bd) { best = s; bd = d; }
      }
      if (best) { best.hit = true; best.seen = t; continue; }
      this.spots.push({ x: c.x, y: c.y, r: this.radius, state: 'watch', since: t, seen: t, hit: true });
    }
    for (const s of this.spots) {
      if (s.state === 'watch') {
        if (t - s.seen > this.lost) s.state = 'gone'; // weitergerollt oder weg
        else if (t - s.since >= this.still) Object.assign(s, { state: 'probe', since: t, frames: 0, hits: 0 });
      } else if (s.state === 'probe') {
        // erst zählen, wenn das graue Bild bei der Kamera angekommen ist
        if (t - s.since > this.latency + 0.08) { s.frames++; if (s.hit) s.hits++; }
        if (t - s.since >= this.latency + 0.08 + this.probe) {
          if (s.frames >= 2 && s.hits / s.frames < 0.34) {
            Object.assign(s, { state: 'gray', until: t + this.keep });
            fresh.push(s);
          } else s.state = 'real'; // ein echter Ball: der Fleck blieb, obwohl die Stelle grau war
        }
      } else if (s.state === 'real') {
        if (t - s.seen > this.lost) s.state = 'gone';
      } else if (s.state === 'gray' && t > s.until) s.state = 'gone';
    }
    this.spots = this.spots.filter((s) => s.state !== 'gone');
    // nicht zu viele graue Stellen: die ältesten fallen zuerst weg
    const gray = this.spots.filter((s) => s.state === 'gray');
    if (gray.length > this.max) {
      const drop = new Set(gray.sort((a, b) => a.until - b.until).slice(0, gray.length - this.max));
      this.spots = this.spots.filter((s) => !drop.has(s));
    }
    return fresh;
  }

  /** Wo gerade grau gemalt wird: Störstellen und laufende Blinzeltests. */
  gray() {
    return this.spots.filter((s) => s.state === 'gray' || s.state === 'probe');
  }
}

/** Malt die Stellen grau: Helligkeit bleibt, die Farbe verschwindet (nur dort, sonst nichts). */
export function paintGray(ctx, spots) {
  if (!spots.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = '#808080';
  for (const s of spots) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Liegt der Punkt im Rechteck (mit etwas Rand)? */
export function inRect(p, r, pad = 0) {
  return !!r && p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
}

/**
 * Entscheidung des Selbst-Checks. Messwerte je Testbild:
 *   dark / light: { ball: Ball gefunden?, noise: Flecken in Ballfarbe je Bild, die nicht der Ball sind }
 *   robin: { farbe: Flecken auf dem farbigen Robin, kontrast: Flecken auf dem schwarz-weißen }
 * current: { inverted, coach } – die bisherige Einstellung (bleibt, wenn beides gleich gut ist).
 * Liefert { inverted, coach, notes: [Sätze für die Anzeige] }.
 */
export function decide({ dark, light, robin, floor }, current = {}) {
  const ok = (m) => m.ball && m.noise < 0.5;
  const notes = [];
  let inverted = !!current.inverted;
  if (ok(dark) && ok(light)) {
    // beide gut: Der Boden entscheidet (falls er eine klare Vorliebe hat), sonst bleibt es
    if (floor?.prefer) {
      inverted = floor.prefer === 'light';
      notes.push(`Der Ball wird in beiden Modi gut erkannt – ${inverted ? 'weißer' : 'dunkler'} Modus gewählt, weil er bei eurem Boden und Licht besser aussieht.`);
    } else {
      notes.push(`Der Ball wird im dunklen und im weißen Modus gut erkannt – es bleibt beim ${inverted ? 'weißen' : 'dunklen'} Modus.`);
    }
  } else if (ok(dark) !== ok(light)) {
    inverted = ok(light);
    const bad = inverted ? dark : light;
    notes.push(`${inverted ? 'Weißer' : 'Dunkler'} Modus: Darin erkennt die Kamera den Ball am besten. ${bad.ball ? `Im ${inverted ? 'dunklen' : 'weißen'} Modus sieht sie auch woanders „Bälle“.` : `Im ${inverted ? 'dunklen' : 'weißen'} Modus findet sie den Ball nicht.`}`);
  } else if (dark.ball !== light.ball) {
    inverted = light.ball;
    notes.push(`${inverted ? 'Weißer' : 'Dunkler'} Modus: Nur darin findet die Kamera den Ball – sie sieht aber auch woanders etwas in Ballfarbe. Boden und Umgebung prüfen.`);
  } else {
    // weniger Störungen entscheiden; sonst bleibt es, wie es ist
    const differs = Math.abs(dark.noise - light.noise) >= 0.5;
    if (differs) inverted = light.noise < dark.noise;
    else if (floor?.prefer) inverted = floor.prefer === 'light';
    const pick = differs
      ? `${inverted ? 'Weißer' : 'Dunkler'} Modus gewählt, weil dort weniger stört.`
      : `Es bleibt beim ${inverted ? 'weißen' : 'dunklen'} Modus.`;
    notes.push(dark.ball
      ? `In beiden Modi sieht die Kamera auch woanders etwas in Ballfarbe. ${pick}`
      : `Die Kamera hat den Ball nicht gefunden – lag er in der Mitte des Felds? ${pick} Danach bitte im Kamerabild auf den Ball klicken.`);
  }
  let coach = 'farbe';
  if (!robin) coach = current.coach ?? 'farbe';
  else if (robin.farbe < 0.5) notes.push('Robin bleibt farbig – die Kamera verwechselt ihn nicht mit dem Ball.');
  else if (robin.kontrast < 0.5) { coach = 'kontrast'; notes.push('Robin wird schwarz-weiß gezeigt – farbig hält die Kamera ihn für den Ball.'); }
  else { coach = 'aus'; notes.push('Robin wird ausgeblendet – selbst in Schwarz-Weiß hält die Kamera ihn für den Ball.'); }
  if (floor?.notes) notes.push(...floor.notes);
  return { inverted, coach, notes };
}

/**
 * Wie sieht der Boden für die Kamera aus? Mittelwerte über das Spielfeld (Pixel RGBA, region: Maske oder null).
 * Liefert { v: Helligkeit (Median), s: Sättigung (Median), h: Farbton (Mittel, nach Sättigung gewichtet) }.
 */
export function floorStats(data, w, h, region = null) {
  const vs = [], ss = [];
  let sx = 0, sy = 0;
  for (let y = 1; y < h; y += 3) {
    for (let x = 1; x < w; x += 3) {
      const i = y * w + x;
      if (region && !region[i]) continue;
      const r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
      const s = max ? d / max : 0;
      vs.push(max); ss.push(s);
      if (d) {
        const hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        sx += Math.cos(hue * Math.PI / 3) * s;
        sy += Math.sin(hue * Math.PI / 3) * s;
      }
    }
  }
  if (!vs.length) return null;
  const median = (a) => a.sort((p, q) => p - q)[a.length >> 1];
  return { v: median(vs), s: median(ss), h: Math.round((Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360) };
}

const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

/**
 * Vorschlag aus dem Boden: dark/light = floorStats unter dunklem und unter weißem Testbild, ballHue = Ballfarbe.
 * Liefert { prefer: 'dark' | 'light' | null, notes: [Sätze] }.
 */
export function floorAdvice({ dark, light }, ballHue = 55) {
  if (!dark || !light) return { prefer: null, notes: [] };
  const notes = [];
  let prefer = null;
  if (light.v - dark.v < 0.15) {
    prefer = 'light';
    notes.push('Boden: Der Beamer kommt kaum gegen das Raumlicht an. Raum abdunkeln (Licht aus, Vorhänge zu) – bis dahin passt der weiße Modus besser.');
  } else if (dark.v > 0.35) {
    prefer = 'light';
    notes.push('Boden: Der Raum ist recht hell, das Dunkle wirkt grau. Der weiße Modus sieht hier klarer aus – oder den Raum abdunkeln.');
  } else if (light.v < 0.4) {
    prefer = 'dark';
    notes.push('Boden: Er ist eher dunkel, Weiß wirkt darauf grau. Der dunkle Modus passt besser.');
  } else {
    notes.push('Boden: hell genug und gut für den Beamer.');
  }
  // Farbstich des Bodens ähnlich wie der Ball? Dann einen anderen Ball vorschlagen.
  if (light.s > 0.2 && hueGap(light.h, ballHue) < 35) {
    const balls = [[55, 'Boden: Er hat einen ähnlichen Farbton wie der Ball. Ein gelber Ball wird hier besser erkannt.'],
      [330, 'Boden: Er hat einen ähnlichen Farbton wie der Ball. Ein neonpinker Ball wird hier besser erkannt.'],
      [25, 'Boden: Er hat einen ähnlichen Farbton wie der Ball. Ein neonoranger Ball wird hier besser erkannt.']];
    const best = balls.reduce((a, b) => (hueGap(b[0], light.h) > hueGap(a[0], light.h) ? b : a));
    notes.push(best[1]);
  }
  return { prefer, notes };
}
