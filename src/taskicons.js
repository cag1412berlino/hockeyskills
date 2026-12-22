// Bilder für die Aufgaben der Schatzsuche: Wer noch nicht lesen kann, erkennt die Aufgabe am Bild
// (und Robin liest sie vor). Alle Symbole sind weiße Linien um den Mittelpunkt, wie die Aufnäher-Symbole;
// r ist der Radius des Aufnähers. Benutzt von der Schatzkammer und der Anzeige im Menü.
import { icons, star } from './ui.js';
import { theme } from './draw.js';

const W = '#ffffff';

function line(ctx, r) {
  ctx.lineWidth = r * 0.08;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = W;
}

/** Punkte: ein Stapel Münzen, oben eine mit Stern. */
function coins(ctx, r) {
  line(ctx, r);
  for (const y of [0.34, 0.16]) {
    ctx.beginPath();
    ctx.ellipse(0, r * y, r * 0.42, r * 0.13, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.02); ctx.lineTo(-r * 0.42, r * 0.34);
  ctx.moveTo(r * 0.42, -r * 0.02); ctx.lineTo(r * 0.42, r * 0.34);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.02, r * 0.42, r * 0.13, 0, 0, Math.PI * 2);
  ctx.fillStyle = W;
  ctx.fill();
  // die oberste Münze steht aufrecht davor, mit Stern
  ctx.beginPath();
  ctx.arc(r * 0.06, -r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = theme.world === 'club' ? 'hsl(222 85% 40%)' : 'rgba(0,0,0,0.25)';
  ctx.fill();
  ctx.stroke();
  star(ctx, r * 0.06, -r * 0.3, r * 0.15, W);
}

/** n Sterne nebeneinander (1 bis 3). */
const stars = (n) => (ctx, r) => {
  const s = n === 1 ? r * 0.46 : n === 2 ? r * 0.32 : r * 0.24;
  for (let i = 0; i < n; i++) star(ctx, (i - (n - 1) / 2) * s * 2.1, n === 3 && i === 1 ? -r * 0.12 : 0, s, W);
};

/** Schnelle Treffer: groß „x3“ wie im Spiel. */
function triple(ctx, r) {
  ctx.font = `600 ${Math.round(r * 0.78)}px ${theme.family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = W;
  ctx.fillText('x3', 0, r * 0.04);
}

/** Höhere Stufe: drei Balken, die letzten zwei gefüllt. */
function level(ctx, r) {
  line(ctx, r);
  [0.32, 0.56, 0.8].forEach((hgt, i) => {
    const x = (i - 1) * r * 0.34 - r * 0.11;
    ctx.beginPath();
    ctx.roundRect(x, r * 0.4 - hgt * r, r * 0.22, hgt * r, r * 0.04);
    if (i > 0) { ctx.fillStyle = W; ctx.fill(); }
    ctx.stroke();
  });
}

/** Neue Übung: ein großer Funkelstern mit zwei kleinen. */
function fresh(ctx, r) {
  const sparkle = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fillStyle = W;
    ctx.fill();
  };
  sparkle(-r * 0.08, r * 0.04, r * 0.48);
  sparkle(r * 0.36, -r * 0.34, r * 0.18);
  sparkle(r * 0.34, r * 0.38, r * 0.12);
}

/** Ein Symbol mit kleinem Stern oben rechts (Stern in einem bestimmten Schwerpunkt). */
const withStar = (icon) => (ctx, r) => {
  ctx.save();
  ctx.translate(-r * 0.1, r * 0.08);
  icon(ctx, r * 0.85);
  ctx.restore();
  star(ctx, r * 0.44, -r * 0.42, r * 0.2, W);
};

/** Das Bild zu einer Aufgabe der Schatzsuche (Funktion (ctx, r) wie ein Aufnäher-Symbol). */
export function taskIcon(m, categories) {
  const cat = categories.find((c) => c.id === m.cat);
  switch (m.type) {
    case 'points': case 'score': return coins;
    case 'stars': return stars(3);
    case 'star': return stars(1);
    case 'two': return stars(2);
    case 'mult': return triple;
    case 'level': return level;
    case 'fresh': return fresh;
    case 'touches': case 'rounds': return icons.stick;
    case 'cat': return cat?.games[0]?.icon ?? icons.stick;
    case 'catstar': return withStar(cat?.games[0]?.icon ?? icons.stick);
    case 'game': return categories.flatMap((c) => c.games).find((g) => g.id === m.game)?.icon ?? icons.stick;
    default: return stars(1);
  }
}
