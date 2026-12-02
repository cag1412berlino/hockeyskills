// Zeichnet alle Abzeichen als Vektorgrafiken im Comic-Stil (wie eine Emaille-Anstecknadel):
// dicke dunkle Kontur, zwei bis drei flache Farbstufen, weiße Glanzlichter. Nur Königsblau, Dunkelblau,
// Weiß, Silber und Gold. Form und Stufe nach assets/abzeichen/PROMPTS.md.
//
//   node tools/abzeichen.js            alle Bilder nach assets/abzeichen/<id>.webp rendern
//   node tools/abzeichen.js --vorschau Übersicht als scratch/abzeichen.png (nur zum Anschauen)
//
// Rendern braucht Playwright (Chromium) und Python mit Pillow (für WebP).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const C = {
  ink: '#0b1233', navy: '#13245e', royal: '#2457e0', royalD: '#1a40ad', royalL: '#5a86f2',
  white: '#ffffff', snow: '#e9eef8', silver: '#c4cedd', silverD: '#8793ab', silverL: '#eef2f8',
  gold: '#e3b54a', goldD: '#a9781f', goldL: '#ffe7a6',
};
const W = 10; // Konturstärke

// ---------- Grundformen ----------
const star5 = (cx, cy, ro, ri, rot = -90) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = ((rot + i * 36) * Math.PI) / 180, r = i % 2 ? ri : ro;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
};
const roundShape = (s) => `M256,${256 - 215 * s}a${215 * s},${215 * s} 0 1,1 -0.1,0Z`;
const shieldShape = (s) => {
  const p = (x, y) => `${(256 + (x - 256) * s).toFixed(1)},${(256 + (y - 256) * s).toFixed(1)}`;
  return `M${p(72, 70)}L${p(440, 70)}C${p(446, 250)} ${p(400, 380)} ${p(256, 466)}C${p(112, 380)} ${p(66, 250)} ${p(72, 70)}Z`;
};
const crestShape = (s) => {
  const p = (x, y) => `${(256 + (x - 256) * s).toFixed(1)},${(256 + (y - 256) * s).toFixed(1)}`;
  return `M${p(80, 112)}L${p(132, 112)}L${p(160, 54)}L${p(208, 100)}L${p(256, 34)}L${p(304, 100)}L${p(352, 54)}L${p(380, 112)}L${p(432, 112)}C${p(438, 270)} ${p(396, 390)} ${p(256, 476)}C${p(116, 390)} ${p(74, 270)} ${p(80, 112)}Z`;
};
const starShape = (s) => star5(256, 270, 238 * s, 118 * s);
const SHAPES = { ROUND: roundShape, SHIELD: shieldShape, CREST: crestShape, STAR: starShape };

// ---------- Bausteine der Motive ----------
const g = (inner, t = '') => `<g${t ? ` transform="${t}"` : ''}>${inner}</g>`;
const o = (w = W) => `stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const shine = (x, y, rx, ry, rot = -30) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#fff" opacity="0.9"/>`;
const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.white}" ${o()}/>
  <path d="M${x - r * 0.62},${y + r * 0.5}A${r},${r} 0 0,0 ${x + r * 0.78},${y - r * 0.42}A${r * 0.82},${r * 0.82} 0 0,1 ${x - r * 0.62},${y + r * 0.5}Z" fill="${C.silver}"/>
  ${[[-0.3, -0.2], [0.15, 0.05], [-0.05, 0.38], [0.38, -0.32]].map(([a, b]) => `<circle cx="${x + a * r}" cy="${y + b * r}" r="${r * 0.09}" fill="${C.silverD}"/>`).join('')}
  <circle cx="${x}" cy="${y}" r="${r}" fill="none" ${o()}/>${shine(x - r * 0.4, y - r * 0.45, r * 0.22, r * 0.12)}`;
const stick = (x, y, len, rot) => g(`<path d="M0,0L0,${len}" ${o(W + 14)} fill="none"/><path d="M0,0L0,${len}" stroke="${C.navy}" stroke-width="14" stroke-linecap="round"/>
  <path d="M0,${len - 6}C0,${len + 40} 52,${len + 40} 52,${len + 10}" fill="none" ${o(W + 22)}/><path d="M0,${len - 6}C0,${len + 40} 52,${len + 40} 52,${len + 10}" fill="none" stroke="${C.white}" stroke-width="22" stroke-linecap="round"/>
  <path d="M0,10L0,${len * 0.28}" stroke="${C.royalL}" stroke-width="5" stroke-linecap="round"/>`, `translate(${x},${y}) rotate(${rot})`);
const starFill = (x, y, r, fill = C.white) => `<path d="${star5(x, y, r, r * 0.46)}" fill="${fill}" ${o(W * 0.7)}/>`;
const sparkle = (x, y, r, fill = C.white) => `<path d="M${x},${y - r}Q${x + r * 0.18},${y - r * 0.18} ${x + r},${y}Q${x + r * 0.18},${y + r * 0.18} ${x},${y + r}Q${x - r * 0.18},${y + r * 0.18} ${x - r},${y}Q${x - r * 0.18},${y - r * 0.18} ${x},${y - r}Z" fill="${fill}"/>`;
const burst = (x, y, r, n = 12, fill = C.white) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r * 0.62 : r; pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`); }
  return `<path d="M${pts.join('L')}Z" fill="${fill}" ${o(W * 0.8)}/>`;
};
const lines = (arr, w = 9, color = C.white) => arr.map(([x1, y1, x2, y2]) => `<path d="M${x1},${y1}L${x2},${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
const ribbon = (txt, y = 372, w = 210) => `<path d="M${256 - w / 2 - 30},${y - 10}L${256 - w / 2},${y - 26}L${256 - w / 2},${y + 30}L${256 - w / 2 - 30},${y + 18}L${256 - w / 2 - 16},${y + 4}Z M${256 + w / 2 + 30},${y - 10}L${256 + w / 2},${y - 26}L${256 + w / 2},${y + 30}L${256 + w / 2 + 30},${y + 18}L${256 + w / 2 + 16},${y + 4}Z" fill="${C.royalD}" ${o(8)}/>
  <rect x="${256 - w / 2}" y="${y - 30}" width="${w}" height="60" rx="8" fill="${C.navy}" ${o(8)}/>
  <text x="256" y="${y + 15}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="44" fill="#fff">${txt}</text>`;
const laurel = (cx, cy, r, col = C.silver, colD = C.silverD) => {
  let s = '';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI / 2 + side * (0.35 + i * 0.32), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      const rot = (a * 180) / Math.PI + (side > 0 ? -60 : 60);
      s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="26" ry="11" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? col : colD}" ${o(6)}/>`;
    }
  }
  return s;
};
const crown = (x, y, w, fill = C.gold) => {
  const h = w * 0.62;
  return `<path d="M${x - w / 2},${y + h / 2}L${x - w / 2},${y - h / 4}L${x - w / 4},${y + h / 8}L${x},${y - h / 2}L${x + w / 4},${y + h / 8}L${x + w / 2},${y - h / 4}L${x + w / 2},${y + h / 2}Z" fill="${fill}" ${o(W * 0.8)}/>
  <path d="M${x - w / 2 + 6},${y + h / 2 - 10}L${x + w / 2 - 6},${y + h / 2 - 10}" stroke="${C.goldD}" stroke-width="7"/>
  ${[-0.25, 0, 0.25].map((k) => `<circle cx="${x + k * w}" cy="${y + h / 4}" r="${w * 0.05}" fill="${C.royal}" ${o(4)}/>`).join('')}`;
};
const check = (x, y, s) => `<path d="M${x - s},${y}L${x - s * 0.3},${y + s * 0.7}L${x + s},${y - s * 0.7}" fill="none" stroke="${C.royal}" stroke-width="${s * 0.42}" stroke-linecap="round" stroke-linejoin="round"/>`;
const calendar = (x, y, w, h, checks, cols = 3) => {
  let s = `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="14" fill="${C.white}" ${o()}/>
    <path d="M${x - w / 2},${y - h / 2 + 14}a14,14 0 0,1 14,-14h${w - 28}a14,14 0 0,1 14,14v26h-${w}Z" fill="${C.royal}" ${o()}/>
    ${[-0.28, 0.28].map((k) => `<rect x="${x + k * w - 6}" y="${y - h / 2 - 16}" width="12" height="30" rx="6" fill="${C.silver}" ${o(6)}/>`).join('')}`;
  const rows = Math.ceil(checks / cols), cw = (w - 30) / cols, ch = (h - 60) / Math.max(rows, 1);
  for (let i = 0; i < checks; i++) {
    const cx = x - w / 2 + 15 + cw * ((i % cols) + 0.5), cy = y - h / 2 + 50 + ch * (Math.floor(i / cols) + 0.5);
    s += check(cx, cy, Math.min(cw, ch) * 0.32);
  }
  return s;
};
const cape = (x, y, w) => `<path d="M${x - w * 0.3},${y}C${x - w * 0.6},${y + w * 0.5} ${x - w * 0.9},${y + w * 0.7} ${x - w},${y + w * 0.95}L${x + w * 0.2},${y + w * 0.8}C${x + w * 0.25},${y + w * 0.4} ${x + w * 0.3},${y + w * 0.2} ${x + w * 0.3},${y}Z" fill="${C.royalD}" ${o()}/>`;
const stopwatch = (frac, extra = '') => `<rect x="236" y="104" width="40" height="30" rx="6" fill="${C.silver}" ${o()}/><circle cx="256" cy="98" r="16" fill="${C.silverL}" ${o()}/>
  <circle cx="256" cy="252" r="112" fill="${C.silverL}" ${o()}/><circle cx="256" cy="252" r="88" fill="${C.white}" ${o(7)}/>
  ${frac >= 1 ? `<circle cx="256" cy="252" r="80" fill="${C.royal}"/>` : `<path d="M256,252L256,172A80,80 0 ${frac > 0.5 ? 1 : 0},1 ${256 + Math.sin(frac * Math.PI * 2) * 80},${252 - Math.cos(frac * Math.PI * 2) * 80}Z" fill="${C.royal}"/>`}
  <path d="M256,252L256,190" ${o(9)}/><circle cx="256" cy="252" r="10" fill="${C.ink}"/>${shine(216, 200, 18, 9)}${extra}`;
const sun = (extra = '') => {
  let rays = '';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; rays += `<path d="M${256 + Math.cos(a) * 118},${250 + Math.sin(a) * 118}L${256 + Math.cos(a + 0.13) * 150},${250 + Math.sin(a + 0.13) * 150}L${256 + Math.cos(a + 0.26) * 118},${250 + Math.sin(a + 0.26) * 118}Z" fill="${i % 2 ? C.gold : C.goldL}" ${o(7)}/>`; }
  return `${rays}<circle cx="256" cy="250" r="104" fill="${C.goldL}" ${o()}/><path d="M168,300A104,104 0 0,0 344,300A104,92 0 0,1 168,300Z" fill="${C.gold}"/><circle cx="256" cy="250" r="104" fill="none" ${o()}/>${extra}`;
};
const target = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.white}" ${o()}/><circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="${C.royal}" ${o(7)}/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="${C.white}" ${o(7)}/><circle cx="${x}" cy="${y}" r="${r * 0.16}" fill="${C.navy}"/>`;
const arrow = (x1, y1, x2, y2) => {
  const a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), s = Math.sin(a);
  return `<path d="M${x1},${y1}L${x2},${y2}" ${o(W + 10)}/><path d="M${x1},${y1}L${x2},${y2}" stroke="${C.silver}" stroke-width="10" stroke-linecap="round"/>
    <path d="M${x2 + c * 14},${y2 + s * 14}L${x2 - c * 26 - s * 18},${y2 - s * 26 + c * 18}L${x2 - c * 26 + s * 18},${y2 - s * 26 - c * 18}Z" fill="${C.silverL}" ${o(7)}/>
    <path d="M${x1 + c * 4 - s * 16},${y1 + s * 4 + c * 16}L${x1 + c * 30},${y1 + s * 30}L${x1 + c * 4 + s * 16},${y1 + s * 4 - c * 16}Z" fill="${C.royal}" ${o(6)}/>`;
};
const heart = (x, y, s, fill = C.white) => `<path d="M${x},${y + s * 0.9}C${x - s * 1.4},${y} ${x - s * 1.1},${y - s * 1.1} ${x},${y - s * 0.45}C${x + s * 1.1},${y - s * 1.1} ${x + s * 1.4},${y} ${x},${y + s * 0.9}Z" fill="${fill}" ${o()}/>`;
const trophy = (x, y, s) => `<path d="M${x - s * 0.7},${y - s}h${s * 1.4}c0,${s * 1.1} -${s * 0.3},${s * 1.4} -${s * 0.7},${s * 1.4}c-${s * 0.4},0 -${s * 0.7},-${s * 0.3} -${s * 0.7},-${s * 1.4}Z" fill="${C.gold}" ${o()}/>
  <path d="M${x - s * 0.68},${y - s * 0.8}c-${s * 0.5},0 -${s * 0.5},${s * 0.7} 0,${s * 0.75}M${x + s * 0.68},${y - s * 0.8}c${s * 0.5},0 ${s * 0.5},${s * 0.7} 0,${s * 0.75}" fill="none" ${o(9)}/>
  <rect x="${x - s * 0.16}" y="${y + s * 0.4}" width="${s * 0.32}" height="${s * 0.35}" fill="${C.goldD}" ${o(7)}/><rect x="${x - s * 0.5}" y="${y + s * 0.72}" width="${s}" height="${s * 0.26}" rx="6" fill="${C.navy}" ${o(7)}/>${shine(x - s * 0.35, y - s * 0.55, s * 0.14, s * 0.07, -70)}`;
const flame = (x, y, s) => `<path d="M${x},${y + s}C${x - s * 1.1},${y + s} ${x - s},${y - s * 0.1} ${x - s * 0.55},${y - s * 0.6}C${x - s * 0.5},${y - s * 0.1} ${x - s * 0.2},${y} ${x - s * 0.15},${y - s * 0.2}C${x - s * 0.3},${y - s * 0.8} ${x},${y - s * 1.2} ${x + s * 0.2},${y - s * 1.4}C${x + s * 0.15},${y - s * 0.8} ${x + s * 0.5},${y - s * 0.6} ${x + s * 0.55},${y - s * 0.9}C${x + s * 1.1},${y - s * 0.3} ${x + s * 1.1},${y + s} ${x},${y + s}Z" fill="${C.royal}" ${o()}/>
  <path d="M${x},${y + s * 0.85}C${x - s * 0.6},${y + s * 0.85} ${x - s * 0.55},${y + s * 0.1} ${x - s * 0.25},${y - s * 0.25}C${x - s * 0.1},${y + s * 0.1} ${x + s * 0.15},${y - s * 0.2} ${x + s * 0.2},${y - s * 0.55}C${x + s * 0.7},${y} ${x + s * 0.6},${y + s * 0.85} ${x},${y + s * 0.85}Z" fill="${C.royalL}"/>`;
const cloud = (x, y, s, fill = C.white) => `<path d="M${x - s},${y + s * 0.3}a${s * 0.35},${s * 0.35} 0 0,1 ${s * 0.15},-${s * 0.6}a${s * 0.45},${s * 0.45} 0 0,1 ${s * 0.75},-${s * 0.25}a${s * 0.4},${s * 0.4} 0 0,1 ${s * 0.75},${s * 0.1}a${s * 0.35},${s * 0.35} 0 0,1 ${s * 0.3},${s * 0.75}Z" fill="${fill}" ${o()}/>`;
const chestBox = (open = true) => `<rect x="140" y="250" width="232" height="130" rx="14" fill="${C.royalD}" ${o()}/><rect x="140" y="250" width="232" height="34" fill="${C.royal}" ${o(8)}/>
  <rect x="160" y="250" width="22" height="130" fill="${C.gold}" ${o(7)}/><rect x="330" y="250" width="22" height="130" fill="${C.gold}" ${o(7)}/>
  <rect x="238" y="268" width="36" height="44" rx="6" fill="${C.goldL}" ${o(7)}/>
  ${open ? `<path d="M140,250L156,176C160,160 352,160 356,176L372,250Z" fill="${C.royal}" ${o()}/><path d="M156,176C160,160 352,160 356,176L352,190C348,176 164,176 160,190Z" fill="${C.royalL}"/>` : ''}`;

// ---------- Motive je Abzeichen ----------
const M = {
  // leichte Abzeichen für den Anfang
  star1: () => `${starFill(256, 250, 120, C.white)}${shine(214, 196, 22, 10)}${sparkle(120, 150, 20)}${sparkle(392, 170, 16)}`,
  r3: () => `${stick(256, 96, 190, 18)}${ball(214, 296, 46)}${ribbon('3')}`,
  touch100: () => `${ball(256, 236, 84)}${lines([[136, 160, 166, 186], [120, 236, 158, 236], [136, 312, 166, 286], [376, 160, 346, 186], [392, 236, 354, 236], [376, 312, 346, 286]], 10)}${ribbon('100')}`,
  mult2: () => `${burst(256, 236, 120, 12, C.royalL)}<text x="256" y="282" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="130" fill="${C.white}" stroke="${C.ink}" stroke-width="12" paint-order="stroke">x2</text>`,
  stars2: () => `${starFill(186, 250, 84)}${starFill(330, 250, 84, C.goldL)}${sparkle(256, 120, 22)}`,
  r5: () => `${stick(196, 100, 200, -24)}${ball(300, 290, 50)}${ribbon('5')}`,
  variety3: () => `<circle cx="256" cy="236" r="120" fill="${C.white}" ${o()}/><circle cx="256" cy="236" r="96" fill="${C.royalL}" fill-opacity="0.35" ${o(6)}/><path d="M256,236L296,150L276,236L216,322Z" fill="${C.royal}" ${o(7)}/><path d="M256,236L296,150L276,236Z" fill="${C.gold}"/><circle cx="256" cy="236" r="12" fill="${C.ink}"/>${ball(130, 120, 22)}${ball(388, 120, 22)}${ball(388, 352, 22)}`,
  score500: () => `${target(256, 236, 116)}${arrow(396, 110, 266, 228)}${ribbon('500', 384, 170)}`,
  medium: () => `<path d="M126,340L206,190L250,250L300,170L386,340Z" fill="${C.silver}" ${o()}/><path d="M300,170L386,340H330Z" fill="${C.silverD}"/><path d="M300,170l-24,44l16,-6l10,14l12,-20Z" fill="${C.white}" ${o(6)}/>${stick(170, 120, 120, -20)}<path d="M290,170V96l50,18l-50,18" fill="${C.royal}" ${o(7)}/>`,
  speed5: () => `${lines([[96, 200, 156, 200], [86, 246, 146, 246], [96, 292, 156, 292]], 12)}${ball(270, 246, 76)}${sparkle(380, 150, 20)}`,
  stars10: () => `${[[176, 200, 40], [256, 160, 48], [336, 200, 40], [206, 286, 34], [306, 286, 34]].map(([x, y, r], i) => starFill(x, y, r, i === 1 ? C.goldL : C.white)).join('')}${ribbon('10', 380, 150)}`,
  minutes10: () => stopwatch(10 / 60, sparkle(392, 140, 18)),
  days2: () => calendar(256, 262, 210, 200, 2, 2),
  cats: () => `${[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2, x = 256 + Math.cos(a) * 118, y = 250 + Math.sin(a) * 112; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="40" fill="${i % 2 ? C.royalL : C.white}" ${o(8)}/>${check(x, y, 20)}`; }).join('')}${ball(256, 250, 44)}`,
  touch1000: () => `${ball(256, 230, 96)}${sparkle(126, 140, 26)}${sparkle(390, 130, 22)}${sparkle(400, 310, 18, C.goldL)}${sparkle(116, 320, 16)}${ribbon('1000')}`,
  first: () => `${lines([[96, 200, 132, 214], [92, 250, 132, 250], [96, 300, 132, 286]], 10)}
    <path d="M150,226h120a60,60 0 1,1 -4,60h-116a22,22 0 0,1 0,-60Z" fill="${C.silverL}" ${o()}/><path d="M160,276h100a60,60 0 0,0 64,40a60,60 0 0,1 -58,-30h-106Z" fill="${C.silver}"/>
    <circle cx="322" cy="256" r="24" fill="${C.navy}" ${o(7)}/><rect x="150" y="226" width="40" height="60" rx="10" fill="${C.royal}" ${o()}/>${shine(220, 240, 30, 8, 0)}
    ${burst(400, 170, 46, 10)}${lines([[360, 140, 372, 116], [400, 112, 404, 92], [436, 134, 452, 116]], 8)}`,
  r10: () => `${stick(200, 110, 210, -28)}${stick(312, 110, 210, 28)}${ball(256, 276, 52)}${ribbon('10')}`,
  r50: () => `${flame(256, 250, 120)}${ball(256, 280, 64)}${ribbon('50')}`,
  r200: () => `${ball(256, 230, 92)}<path d="M168,206Q256,170 344,206L340,232Q256,198 172,232Z" fill="${C.royal}" ${o(8)}/>
    <ellipse cx="226" cy="236" rx="12" ry="16" fill="${C.ink}"/><ellipse cx="286" cy="236" rx="12" ry="16" fill="${C.ink}"/><path d="M226,214L246,222M286,214L266,222" ${o(8)}/>
    <path d="M232,276Q256,292 282,276" fill="none" ${o(8)}/><path d="M344,252Q392,250 390,206" fill="none" ${o(26)}/><path d="M344,252Q392,250 390,206" fill="none" stroke="${C.white}" stroke-width="12" stroke-linecap="round"/><circle cx="392" cy="196" r="20" fill="${C.white}" ${o(8)}/>${ribbon('200')}`,
  variety: () => `${[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2, x = 256 + Math.cos(a) * 128, y = 250 + Math.sin(a) * 110; return `<path d="M${256 + Math.cos(a - 0.5) * 128},${250 + Math.sin(a - 0.5) * 110}A128,110 0 0,1 ${x},${y}" fill="none" stroke="${C.white}" stroke-width="7" stroke-dasharray="4 12" stroke-linecap="round"/>${ball(x, y, 26)}`; }).join('')}${stick(256, 150, 150, 0)}`,
  s_short: () => stopwatch(0.25, `<path d="M196,118q-16,-24 0,-44M316,118q16,-24 0,-44" fill="none" stroke="${C.white}" stroke-width="8" stroke-linecap="round"/>`),
  s_medium: () => stopwatch(0.5, lines([[96, 210, 136, 210], [86, 252, 132, 252], [96, 294, 136, 294]], 10)),
  s_full: () => `${laurel(256, 262, 156, C.gold, C.goldD)}${stopwatch(1)}`,
  custom: () => `<rect x="150" y="112" width="200" height="270" rx="16" fill="${C.royalD}" ${o()}/><rect x="166" y="138" width="168" height="230" rx="8" fill="${C.white}" ${o(7)}/><rect x="212" y="96" width="76" height="34" rx="10" fill="${C.silver}" ${o()}/>
    <circle cx="206" cy="190" r="16" fill="none" stroke="${C.royal}" stroke-width="7"/><path d="M276,176l24,24m0,-24l-24,24M198,300l22,22m0,-22l-22,22" stroke="${C.navy}" stroke-width="7" stroke-linecap="round"/><path d="M216,206Q260,260 296,226M232,306Q290,316 300,254" fill="none" stroke="${C.royal}" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 14"/>
    ${g(`<rect x="-14" y="-110" width="28" height="170" rx="6" fill="${C.silver}" ${o()}/><path d="M-14,60L0,96L14,60Z" fill="${C.white}" ${o(7)}/><rect x="-14" y="-110" width="28" height="30" fill="${C.royal}" ${o(7)}/>`, 'translate(352,250) rotate(28)')}`,
  train10: () => `${stick(318, 96, 150, 22)}<path d="M136,196h240a20,20 0 0,1 20,20v110a20,20 0 0,1 -20,20h-240a20,20 0 0,1 -20,-20v-110a20,20 0 0,1 20,-20Z" fill="${C.royal}" ${o()}/>
    <path d="M196,196q0,-50 60,-50t60,50" fill="none" ${o(14)}/><path d="M116,236h280" ${o(8)}/><rect x="226" y="222" width="60" height="28" rx="8" fill="${C.white}" ${o(7)}/>${shine(160, 214, 30, 7, 0)}${ribbon('10', 380)}`,
  days3: () => calendar(256, 262, 220, 220, 3, 3),
  days7: () => `${cape(256, 150, 210)}${calendar(256, 262, 240, 200, 7, 4)}`,
  days14: () => `${calendar(226, 278, 200, 190, 6, 3)}${calendar(290, 246, 200, 190, 6, 3)}${starFill(356, 136, 34, C.gold)}`,
  days30: () => `${cape(256, 140, 220)}${calendar(256, 264, 250, 230, 12, 4)}${sparkle(116, 140, 22)}${sparkle(400, 150, 18)}${sparkle(400, 380, 16)}`,
  daily: () => sun(`<path d="M156,224Q256,192 356,224L352,252Q256,222 160,252Z" fill="${C.royal}" ${o(8)}/><ellipse cx="226" cy="262" rx="11" ry="14" fill="${C.ink}"/><ellipse cx="286" cy="262" rx="11" ry="14" fill="${C.ink}"/><path d="M216,292Q256,322 296,292" fill="none" ${o(9)}/>`),
  daily15: () => sun(`<path d="M168,238h76l6,10h12l6,-10h76v14q-4,34 -40,34t-42,-34h-12q-6,34 -42,34t-40,-34Z" fill="${C.navy}" ${o(7)}/>${shine(200, 250, 14, 6, 0)}${shine(300, 250, 14, 6, 0)}<path d="M222,306Q256,326 290,306" fill="none" ${o(9)}/>
    <path d="M352,330h36a14,14 0 0,1 0,28h-6a12,12 0 0,1 0,24h-30Z M352,326v-30a14,14 0 0,1 28,0v30" fill="${C.goldL}" ${o(8)}/>`),
  star3: () => `${target(256, 290, 100)}${ball(256, 290, 34)}${lines([[184, 220, 206, 246], [328, 220, 306, 246]], 8)}${starFill(170, 158, 30)}${starFill(256, 124, 36)}${starFill(342, 158, 30)}`,
  stars25: () => `<path d="M176,150h160v20q34,30 34,90v80a30,30 0 0,1 -30,30h-168a30,30 0 0,1 -30,-30v-80q0,-60 34,-90Z" fill="${C.royalL}" fill-opacity="0.35" ${o()}/><rect x="166" y="124" width="180" height="34" rx="10" fill="${C.silver}" ${o()}/>
    ${starFill(220, 300, 24, C.goldL)}${starFill(282, 316, 26)}${starFill(250, 250, 22, C.gold)}${starFill(306, 262, 20, C.goldL)}${starFill(206, 352, 18)}${starFill(296, 360, 18, C.gold)}${shine(196, 206, 10, 26, 10)}${ribbon('25', 382, 150)}`,
  stars100: () => `<circle cx="256" cy="236" r="140" fill="${C.navy}" ${o()}/>${[[190, 170, 22], [300, 150, 18], [240, 230, 26], [330, 250, 20], [180, 270, 16], [280, 310, 22]].map(([x, y, r], i) => `${lines([[x - r * 1.8, y - r * 2.6, x - r * 0.4, y - r * 0.6]], 6, i % 2 ? C.goldL : C.snow)}${starFill(x, y, r, i % 2 ? C.goldL : C.white)}`).join('')}${ribbon('100', 386, 170)}`,
  stars250: () => `<ellipse cx="256" cy="236" rx="150" ry="40" transform="rotate(-16 256 236)" fill="none" ${o(28)}/><circle cx="256" cy="236" r="84" fill="${C.royal}" ${o()}/><path d="M190,276A84,84 0 0,0 332,200A84,70 0 0,1 190,276Z" fill="${C.royalD}"/>${shine(226, 196, 20, 10)}
    <path d="M110,262A150,40 -16 0,0 402,180" transform="rotate(0)" fill="none" stroke="${C.silver}" stroke-width="16" stroke-linecap="round"/>${starFill(130, 150, 18)}${starFill(390, 300, 16, C.goldL)}${sparkle(370, 120, 16)}${sparkle(140, 330, 14, C.goldL)}${ribbon('250', 384, 170)}`,
  all3: () => `${starFill(160, 270, 52)}${starFill(352, 270, 52)}${starFill(256, 250, 70, C.goldL)}${crown(256, 150, 100)}${sparkle(110, 180, 18)}${sparkle(402, 180, 18)}`,
  cat_treffen: () => `${target(256, 250, 110)}${burst(256, 250, 70, 10, C.white)}${ball(256, 250, 38)}${lines([[140, 120, 170, 150], [372, 120, 342, 150]], 9)}`,
  cat_fuehren: () => `<path d="M120,330L170,230L220,320L270,210L320,300" fill="none" stroke="${C.white}" stroke-width="12" stroke-dasharray="2 18" stroke-linecap="round"/>${stick(330, 110, 170, 22)}${ball(340, 310, 36)}`,
  cat_wechsel: () => `<path d="M150,190Q256,110 362,190" fill="none" ${o(W + 16)}/><path d="M150,190Q256,110 362,190" fill="none" stroke="${C.white}" stroke-width="16" stroke-linecap="round"/><path d="M362,190l-6,-40l-34,26z" fill="${C.white}" ${o(8)}/>
    <path d="M362,320Q256,400 150,320" fill="none" ${o(W + 16)}/><path d="M362,320Q256,400 150,320" fill="none" stroke="${C.royalL}" stroke-width="16" stroke-linecap="round"/><path d="M150,320l6,40l34,-26z" fill="${C.royalL}" ${o(8)}/>${ball(256, 256, 48)}`,
  cat_stoppen: () => `${lines([[100, 220, 160, 230], [96, 260, 156, 262], [104, 300, 160, 292]], 10)}${burst(250, 266, 78, 9)}${ball(244, 266, 38)}${stick(318, 120, 140, 18)}`,
  cat_tricks: () => `<path d="M140,320C140,160 330,140 330,230C330,300 230,300 230,230C230,170 320,150 380,170" fill="none" stroke="${C.white}" stroke-width="10" stroke-dasharray="2 16" stroke-linecap="round"/>${ball(380, 170, 30)}${stick(170, 210, 120, -30)}${sparkle(300, 330, 18)}${sparkle(120, 200, 14, C.goldL)}${sparkle(350, 110, 14)}`,
  mult4: () => `${burst(256, 250, 130, 12, C.royalL)}<path d="M286,96L186,272h58l-34,150l112,-196h-62l38,-130Z" fill="${C.gold}" ${o()}/><path d="M286,96l-42,130h40Z" fill="${C.goldL}"/>
    <text x="350" y="370" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="72" fill="#fff" stroke="${C.ink}" stroke-width="10" paint-order="stroke">x4</text>`,
  hard: () => `<path d="M126,330L150,200L222,140L320,150L384,222L392,330Z" fill="${C.silver}" ${o()}/><path d="M150,200L222,140L250,180L196,230Z M320,150L384,222L330,226Z" fill="${C.silverL}"/><path d="M126,330L392,330L372,300L150,300Z" fill="${C.silverD}"/>
    <path d="M200,330l30,-60l-20,-40l36,-50M330,240l-40,40l10,50" fill="none" ${o(7)}/>${ball(262, 238, 40)}`,
  hardall: () => `${stick(256, 70, 90, 0)}<path d="M156,250Q156,140 256,140Q356,140 356,250V350H156Z" fill="${C.silver}" ${o()}/><path d="M156,250Q156,140 256,140Q290,140 316,156Q216,170 200,350H156Z" fill="${C.silverL}"/>
    <rect x="176" y="232" width="160" height="26" rx="8" fill="${C.ink}"/><path d="M200,290h112M200,318h112" ${o(8)}/><path d="M256,140V350" ${o(8)}/><path d="M156,350h200" ${o(14)}/>`,
  score1500: () => `${target(240, 250, 120)}${arrow(400, 120, 250, 244)}${ribbon('1500', 384, 190)}`,
  score2500: () => `${target(256, 226, 112)}${arrow(400, 100, 264, 220)}${trophy(178, 296, 58)}${ribbon('2500', 388, 190)}`,
  flawless: () => `<circle cx="256" cy="250" r="128" fill="${C.royalL}" fill-opacity="0.3" stroke="${C.royalL}" stroke-width="10"/><path d="M160,190A128,128 0 0,1 230,126" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>${heart(256, 252, 78)}${shine(222, 222, 18, 9)}`,
  flawless5: () => `${heart(256, 252, 88, C.silver)}<path d="M256,330C190,280 182,240 200,214" fill="none" stroke="${C.silverD}" stroke-width="12"/><path d="M190,230h132M180,270h152" ${o(7)}/>
    ${[[200, 214], [312, 214], [180, 254], [332, 254], [256, 310], [218, 290], [294, 290]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${C.silverL}" ${o(4)}/>`).join('')}${shine(214, 196, 20, 9)}`,
  all: () => `${[0, 1, 2, 3, 4, 5].map((i) => { const x = 166 + (i % 3) * 90, y = 196 + Math.floor(i / 3) * 104; return `<rect x="${x - 42}" y="${y - 48}" width="84" height="96" rx="12" fill="${i % 2 ? C.royal : C.royalL}" ${o(8)}/>`; }).join('')}
    ${[[166, 196, 'b'], [256, 196, 's'], [346, 196, 't'], [166, 300, 'h'], [256, 300, 'x'], [346, 300, 'a']].map(([x, y, k]) => k === 'b' ? `<circle cx="${x}" cy="${y}" r="18" fill="#fff" ${o(6)}/>` : k === 's' ? `<path d="${star5(x, y, 22, 10)}" fill="#fff" ${o(5)}/>` : k === 't' ? `<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#fff" stroke-width="7"/><circle cx="${x}" cy="${y}" r="6" fill="#fff"/>` : k === 'h' ? heart(x, y, 18) : k === 'x' ? `<path d="M${x},${y - 26}V${y + 14}q0,14 18,10" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>` : `<path d="M${x},${y + 22}V${y - 20}m-14,14l14,-14l14,14" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}`,
  speed10: () => `<path d="M136,300A120,120 0 1,1 376,300" fill="${C.white}" ${o()}/><path d="M156,300A100,100 0 0,1 256,200" fill="none" stroke="${C.royal}" stroke-width="20"/><path d="M256,300L256,212" ${o(12)}/><circle cx="256" cy="300" r="16" fill="${C.ink}"/>
    ${lines([[110, 350, 200, 350], [130, 380, 210, 380]], 10)}${ball(270, 358, 30)}`,
  speed18: () => `<path d="M216,330q-20,70 40,110q60,-40 40,-110z" fill="${C.white}" ${o()}/><path d="M236,330q-6,50 20,76q26,-26 20,-76z" fill="${C.royalL}"/>
    <path d="M206,190q0,-60 50,-90q50,30 50,90v150h-100Z" fill="${C.silverL}" ${o()}/><path d="M206,250l-44,50v40l44,-16Z M306,250l44,50v40l-44,-16Z" fill="${C.royal}" ${o()}/><circle cx="256" cy="230" r="24" fill="${C.royal}" ${o(8)}/>${ball(256, 112, 30)}${shine(228, 170, 8, 30, 10)}`,
  duel: () => `${stick(190, 110, 230, -34)}${stick(322, 110, 230, 34)}${burst(256, 270, 86, 11)}<text x="256" y="296" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="72" fill="${C.royal}" stroke="${C.ink}" stroke-width="8" paint-order="stroke">VS</text>`,
  duel5: () => `${burst(256, 280, 120, 12, C.royalL)}${stick(186, 150, 210, -34)}${stick(326, 150, 210, 34)}${crown(256, 140, 130)}`,
  rank: () => `${cloud(176, 300, 90)}${cloud(330, 310, 86)}<path d="M256,96L340,200h-46v150h-76v-150h-46Z" fill="${C.white}" ${o()}/><path d="M256,96L340,200h-46v150h-38V96Z" fill="${C.silver}"/>${starFill(130, 160, 22, C.goldL)}${starFill(384, 150, 24)}${sparkle(380, 240, 14)}`,
  xp100k: () => `<path d="M176,140h160l50,70l-130,160l-130,-160Z" fill="${C.royalL}" ${o()}/><path d="M176,140l30,70h100l30,-70M126,210h260M206,210l50,160l50,-160" fill="none" ${o(7)}/><path d="M206,210l50,160l-130,-160Z" fill="${C.royal}"/><path d="M336,140l50,70h-80Z" fill="${C.royalD}"/>${shine(214, 164, 22, 8, 0)}${sparkle(120, 130, 20)}${sparkle(400, 300, 16)}${ribbon('100k', 392, 170)}`,
  legend: () => `${laurel(256, 270, 130, C.gold, C.goldD)}${crown(256, 240, 190)}${sparkle(130, 130, 20)}${sparkle(386, 120, 22)}${sparkle(256, 92, 16, C.goldL)}`,
  president: () => `${stick(150, 120, 240, -24)}${stick(362, 120, 240, 24)}${trophy(256, 266, 104)}${crown(256, 126, 96)}${sparkle(120, 300, 18)}${sparkle(392, 300, 18)}`,
  career10: () => `<ellipse cx="256" cy="330" rx="170" ry="40" fill="${C.royalL}" ${o()}/><path d="M140,330Q256,250 372,330Z" fill="${C.silverL}" ${o()}/>
    <path d="M226,316Q220,220 250,160" fill="none" ${o(22)}/><path d="M226,316Q220,220 250,160" fill="none" stroke="${C.silver}" stroke-width="12" stroke-linecap="round"/>
    ${[-60, -20, 25, 70].map((a) => `<path d="M250,160q${Math.cos((a * Math.PI) / 180) * 50},${Math.sin((a * Math.PI) / 180) * 20 - 30} ${Math.cos((a * Math.PI) / 180) * 90},${Math.sin((a * Math.PI) / 180) * 60 + 10}q-30,-30 -${Math.cos((a * Math.PI) / 180) * 90},-${Math.sin((a * Math.PI) / 180) * 60 + 10}z" fill="${C.navy}" ${o(7)}/>`).join('')}
    <path d="M310,300V200" ${o(8)}/><path d="M310,200l48,16l-48,18z" fill="${C.royal}" ${o(7)}/>`,
  career30: () => `<path d="M96,370L210,160L256,220L300,140L420,370Z" fill="${C.royalD}" ${o()}/><path d="M210,160L176,222l22,-6l16,20l22,-24ZM300,140l-30,52l18,-4l16,18l14,-26l18,4Z" fill="${C.white}" ${o(6)}/><path d="M300,140L420,370H330Z" fill="${C.navy}" opacity="0.6"/>
    <path d="M300,140V70" ${o(8)}/><path d="M300,70l60,20l-60,22z" fill="${C.royalL}" ${o(7)}/>${sparkle(380, 120, 16)}`,
  chest1: () => `${burst(256, 160, 110, 14, C.goldL)}${starFill(206, 150, 22)}${starFill(306, 140, 26)}${starFill(256, 104, 20, C.white)}${chestBox(true)}`,
  chest10: () => `${chestBox(true)}${[[190, 214], [226, 196], [262, 206], [298, 192], [330, 214], [214, 232], [280, 228], [246, 176]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="12" fill="${C.gold}" ${o(6)}/>`).join('')}<path d="M150,400l30,-30l30,30l-30,20Z" fill="${C.royalL}" ${o(6)}/><path d="M330,410l24,-24l24,24l-24,16Z" fill="${C.white}" ${o(6)}/><circle cx="384" cy="360" r="20" fill="${C.gold}" ${o(6)}/>${sparkle(120, 180, 16)}${sparkle(396, 170, 18)}`,
  collector: () => `${[-36, -12, 12, 36].map((a, i) => g(`<circle cx="0" cy="-70" r="56" fill="${[C.royal, C.silver, C.royalL, C.gold][i]}" ${o(8)}/><circle cx="0" cy="-70" r="38" fill="none" stroke="#fff" stroke-width="6"/>${i === 3 ? `<path d="${star5(0, -70, 26, 12)}" fill="#fff"/>` : ''}`, `translate(256,320) rotate(${a})`)).join('')}${ribbon('30', 382, 150)}`,
};

const SPEC = {
  star1: ['STAR', 1], r3: ['ROUND', 1], touch100: ['ROUND', 1], mult2: ['SHIELD', 1], stars2: ['STAR', 1], r5: ['ROUND', 1],
  variety3: ['ROUND', 1], score500: ['SHIELD', 1], medium: ['SHIELD', 1], speed5: ['SHIELD', 1], stars10: ['STAR', 1],
  minutes10: ['ROUND', 1], days2: ['ROUND', 1], cats: ['SHIELD', 2], touch1000: ['ROUND', 2],
  first: ['ROUND', 1], r10: ['ROUND', 1], r50: ['ROUND', 2], r200: ['ROUND', 3], variety: ['ROUND', 2],
  s_short: ['ROUND', 1], s_medium: ['ROUND', 2], s_full: ['ROUND', 3], custom: ['ROUND', 2], train10: ['ROUND', 2],
  days3: ['ROUND', 1], days7: ['ROUND', 2], days14: ['ROUND', 2], days30: ['ROUND', 3], daily: ['ROUND', 1], daily15: ['ROUND', 2],
  star3: ['STAR', 1], stars25: ['STAR', 1], stars100: ['STAR', 2], stars250: ['STAR', 3], all3: ['STAR', 3],
  cat_treffen: ['SHIELD', 2, true], cat_fuehren: ['SHIELD', 2, true], cat_wechsel: ['SHIELD', 2, true], cat_stoppen: ['SHIELD', 2, true], cat_tricks: ['SHIELD', 2, true],
  mult4: ['SHIELD', 2], hard: ['SHIELD', 2], hardall: ['SHIELD', 3], score1500: ['SHIELD', 2], score2500: ['SHIELD', 3],
  flawless: ['SHIELD', 1], flawless5: ['SHIELD', 3], all: ['SHIELD', 2], speed10: ['SHIELD', 2], speed18: ['SHIELD', 3],
  duel: ['SHIELD', 1], duel5: ['SHIELD', 3],
  rank: ['CREST', 1], xp100k: ['CREST', 2], legend: ['CREST', 3], president: ['CREST', 3, false, true],
  career10: ['CREST', 2], career30: ['CREST', 3], chest1: ['CREST', 2], chest10: ['CREST', 3], collector: ['CREST', 3],
};

// Je Übung ein Abzeichen für den ersten Stern: großer Stern, Ball und der Name der Übung auf dem Band
const { allCategories } = await import('../src/games/index.js');
for (const game of allCategories.flatMap((c) => c.games)) {
  const id = `g_${game.id}`;
  if (SPEC[id]) continue;
  const name = game.name.length > 14 ? `${game.name.slice(0, 13)}.` : game.name;
  const fs = Math.min(40, Math.floor(330 / (name.length * 0.62)));
  M[id] = () => `${starFill(256, 220, 118, C.goldL)}${shine(218, 170, 20, 9)}${ball(330, 286, 34)}${sparkle(130, 140, 18)}${sparkle(390, 120, 14)}
  <rect x="96" y="338" width="320" height="64" rx="10" fill="${C.navy}" ${o(8)}/>
  <text x="256" y="${370 + fs * 0.36}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${fs}" fill="#fff">${name}</text>`;
  SPEC[id] = ['STAR', 1];
}

/** Ein Abzeichen als SVG (512 × 512, durchsichtiger Hintergrund). */
export function badgeSVG(id) {
  const [shape, tier, wreath, ornate] = SPEC[id];
  const P = SHAPES[shape];
  const rim = tier === 3 ? [C.gold, C.goldL, C.goldD] : tier === 2 ? [C.silver, C.silverL, C.silverD] : [C.royal, C.royalL, C.royalD];
  const inner = shape === 'STAR' ? 0.8 : 0.86;
  const defs = `<defs><clipPath id="face"><path d="${P(inner)}"/></clipPath></defs>`;
  let out = '';
  if (wreath) out += laurel(256, 290, 214, C.silver, C.silverD);
  if (tier === 3) {
    // Band unter dem Abzeichen
    out += `<path d="M120,430L160,410L160,470L120,486L134,458Z M392,430L352,410L352,470L392,486L378,458Z" fill="${C.goldD}" ${o(8)}/><path d="M150,400h212v58h-212Z" fill="${C.royal}" ${o(8)}/><path d="M150,400h212v14h-212Z" fill="${C.royalL}"/>`;
  }
  // Rand (Emaille-Nadel): Rand, Innenfläche zweifarbig, Kontur
  out += `<path d="${P(1)}" fill="${rim[0]}" ${o(14)}/>`;
  out += `<path d="${P(1)}" fill="none" stroke="${rim[1]}" stroke-width="6" transform="translate(-3,-3)" opacity="0.8"/>`;
  if (tier === 1) out += `<path d="${P(0.95)}" fill="none" stroke="#fff" stroke-width="7"/>`;
  out += `<path d="${P(inner)}" fill="${C.royal}" ${o(9)}/>`;
  out += `<g clip-path="url(#face)"><path d="M0,330L512,200V512H0Z" fill="${C.royalD}"/><path d="M0,120L512,40V0H0Z" fill="${C.royalL}" opacity="0.5"/></g>`;
  out += `<path d="${P(inner)}" fill="none" ${o(9)}/>`;
  // Nieten (Stufe 2) und Funkeln (Stufe 3) auf dem Rand
  if (tier >= 2) {
    const pts = shape === 'ROUND' ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [256 + Math.cos((i / 8) * Math.PI * 2 + 0.39) * 200, 256 + Math.sin((i / 8) * Math.PI * 2 + 0.39) * 200])
      : shape === 'STAR' ? [0, 1, 2, 3, 4].map((i) => [256 + Math.cos(((-90 + i * 72) * Math.PI) / 180) * 205, 270 + Math.sin(((-90 + i * 72) * Math.PI) / 180) * 205])
        : [[100, 96], [412, 96], [86, 220], [426, 220], [140, 380], [372, 380]];
    out += pts.map(([x, y]) => (tier === 2 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="${C.silverL}" ${o(4)}/>` : sparkle(x, y, 14, '#fff'))).join('');
  }
  if (ornate) out += `${sparkle(60, 250, 26, C.goldL)}${sparkle(452, 250, 26, C.goldL)}${sparkle(256, 22, 20, C.goldL)}`;
  // Glanz oben links auf dem Rand
  out += `<path d="${P(1)}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="70 2000" stroke-dashoffset="-40" opacity="0.9"/>`;
  out += `<g transform="translate(256,262) scale(${shape === 'STAR' ? 0.7 : 0.86}) translate(-256,-256)">${M[id]()}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${defs}${out}</svg>`;
}

export const BADGE_IDS = Object.keys(SPEC);

// ---------- Rendern ----------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const outDir = join(root, 'assets/abzeichen');
  mkdirSync(outDir, { recursive: true });
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  const preview = process.argv.includes('--vorschau');
  const tmp = join(root, '.abzeichen-tmp');
  mkdirSync(tmp, { recursive: true });
  for (const id of BADGE_IDS) {
    await page.setContent(`<html><body style="margin:0;background:transparent">${badgeSVG(id)}</body></html>`);
    await page.screenshot({ path: join(tmp, `${id}.png`), omitBackground: true, clip: { x: 0, y: 0, width: 512, height: 512 } });
  }
  await browser.close();
  // PNG → WebP (mit Durchsichtigkeit), bei --vorschau zusätzlich eine Übersicht
  execFileSync('python3', ['-I', '-c', `
import sys, os
from PIL import Image
src, dst, prev, ids = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
for i in ids:
    Image.open(os.path.join(src, i + '.png')).save(os.path.join(dst, i + '.webp'), 'WEBP', quality=88, method=6)
if prev:
    cols = 8; rows = (len(ids) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * 200, rows * 200), (5, 10, 26, 255))
    for k, i in enumerate(ids):
        im = Image.open(os.path.join(src, i + '.png')).resize((190, 190))
        sheet.alpha_composite(im, ((k % cols) * 200 + 5, (k // cols) * 200 + 5))
    sheet.save(prev)
for i in ids: os.remove(os.path.join(src, i + '.png'))
os.rmdir(src)
`, tmp, outDir, preview ? join(root, 'abzeichen-vorschau.png') : '', BADGE_IDS.join(',')]);
  console.log(`${BADGE_IDS.length} Abzeichen gerendert.`);
}
