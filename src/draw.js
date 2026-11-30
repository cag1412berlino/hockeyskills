// Grundbausteine fürs Zeichnen: Schrift, Leuchten, Farbtöne, Stern.
// Alles andere (Figuren, Buttons) baut darauf auf.
export const theme = {
  family: '"Fredoka", system-ui, sans-serif',
  px: 1, // Bildschirm-Pixel pro Feld-Einheit (für den Leuchteffekt)
  glow: 1, // Stärke des Leuchtens, 0 = aus (die App nimmt es zurück, wenn das Bild ruckelt)
  world: 'space', // aktuelle Themenwelt: bestimmt, wie Wesen und Sammelstücke aussehen
  figures: 'classic', // Figuren im Spiel: 'classic' = Kugeln und Sterne, 'garden' = Blumen und Schmetterlinge
  ballRadius: 35, // Ballradius in Feld-Einheiten (die Engine trägt den aktuellen Wert ein)
};

/** Sanftes Leuchten für alles, was danach gezeichnet wird. Mit noGlow wieder ausschalten. */
export function glow(ctx, color, blur = 22) {
  ctx.shadowColor = color;
  // Auf dem Beamer frisst jeder Schein Kontrast: Kanten bleiben hart. (blur bleibt als Parameter,
  // damit die Aufrufe unverändert bleiben.)
  ctx.shadowBlur = 0;
}

export function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

/** Hellere oder dunklere Variante einer Spielfarbe (hsl-Farben aus der Palette). */
export function tone(color, lightness, saturation = 90) {
  const m = /hsl\((\d+(?:\.\d+)?)/.exec(color);
  return m ? `hsl(${m[1]} ${saturation}% ${lightness}%)` : color;
}

/**
 * Text. blur = Stärke des Scheins (0 = keiner). weight = Schriftstärke (400 fein, 500 normal, 600 kräftig).
 */
export function text(ctx, str, x, y, size, color = '#fff', align = 'center', blur = size * 0.2, weight = 500) {
  // Blasse und feine Schrift geht auf dem Boden unter: mindestens normale Stärke, fast volle Deckkraft
  const pale = /^rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*(0?\.\d+)\s*\)$/.exec(color);
  if (pale && +pale[1] >= 0.4 && +pale[1] < 0.9) color = 'rgba(255,255,255,0.9)';
  ctx.font = `${Math.max(500, weight)} ${size}px ${theme.family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (blur) glow(ctx, color, blur);
  ctx.fillText(String(str), x, y);
  noGlow(ctx);
}

/** Überschrift: kräftige, helle Schrift mit etwas Luft zwischen den Buchstaben. */
export function title(ctx, str, x, y, size, color) {
  ctx.letterSpacing = `${(size * 0.015).toFixed(1)}px`;
  text(ctx, str, x, y, size, tone(color, 93), 'center', size * 0.45, 600);
  ctx.shadowColor = color;
  ctx.letterSpacing = '0px';
}

/** Kleine Beschriftung in Großbuchstaben, z. B. "PUNKTE". Nie kleiner als 22: sonst vom Stehen aus nicht lesbar. */
export function caption(ctx, str, x, y, size = 22, color = 'rgba(255,255,255,0.9)', align = 'left') {
  size = Math.max(22, size);
  ctx.letterSpacing = `${(size * 0.08).toFixed(1)}px`;
  text(ctx, String(str).toUpperCase(), x, y, size, color, align, 0, 500);
  ctx.letterSpacing = '0px';
}

export function star(ctx, x, y, r, color = '#fff', rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.5 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineWidth = r * 0.14;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.fill();
}
