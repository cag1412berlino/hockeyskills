// Zeichnet die Spielfiguren (Sprites) im Comic-Stil: dicke dunkle Kontur, zwei bis drei flache
// Farbstufen, weiße Glanzlichter, leichte Draufsicht. Nur Blau, Dunkelblau, Weiß, Silber, Hellgrau,
// Eis-Türkis und gedämpfte graubraune Naturtöne. NEUTRAL-Figuren nur in Weiß/Hellgrau (die App färbt
// sie ein). Ausgabe: assets/sprites/<id>.webp, 512 × 512, durchsichtiger Hintergrund.
//
//   node tools/sprites.js            alle Figuren rendern
//   node tools/sprites.js --vorschau zusätzlich eine Übersicht (sprites-vorschau.png im Projektordner)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const C = {
  ink: '#0b1233', navy: '#13245e', navyL: '#23388a', royal: '#2457e0', royalD: '#1a40ad', royalL: '#5a86f2',
  white: '#ffffff', lg: '#e3e8f0', grey: '#b8c1cf', greyD: '#7f8aa0', silver: '#c9d2df', silverL: '#eef2f8',
  ice: '#8fe3f5', iceD: '#4bb9dc', iceL: '#d9f7fd',
  stone: '#9aa1ab', stoneD: '#737a85', stoneL: '#c3c9d1', wood: '#8d7f70', woodD: '#6a5f54', woodL: '#ab9e90',
  brick: '#8f8378', brickD: '#6e645b', brickL: '#b3a89c',
};
const o = (w = 12) => `stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const shine = (x, y, rx, ry, rot = -30, op = 0.95) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#fff" opacity="${op}"/>`;
const sparkle = (x, y, r, fill = '#fff') => `<path d="M${x},${y - r}Q${x + r * 0.16},${y - r * 0.16} ${x + r},${y}Q${x + r * 0.16},${y + r * 0.16} ${x},${y + r}Q${x - r * 0.16},${y + r * 0.16} ${x - r},${y}Q${x - r * 0.16},${y - r * 0.16} ${x},${y - r}Z" fill="${fill}" ${o(4)}/>`;
const star5 = (cx, cy, ro, ri, rot = -90) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = ((rot + i * 36) * Math.PI) / 180, r = i % 2 ? ri : ro; p.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`); }
  return `M${p.join('L')}Z`;
};
// große freundliche Augen; look = Richtung der Pupillen
const eyes = (x, y, s, gap = 0.9, look = [0.15, 0.1], brows = 'cheeky') => [-1, 1].map((k) => {
  const ex = x + k * s * gap, ey = y;
  return `<ellipse cx="${ex}" cy="${ey}" rx="${s * 0.62}" ry="${s * 0.72}" fill="#fff" ${o(8)}/>
    <circle cx="${ex + look[0] * s}" cy="${ey + look[1] * s}" r="${s * 0.36}" fill="${C.ink}"/>
    <circle cx="${ex + look[0] * s - s * 0.14}" cy="${ey + look[1] * s - s * 0.16}" r="${s * 0.13}" fill="#fff"/>
    ${brows === 'cheeky' ? `<path d="M${ex - s * 0.55},${ey - s * 1.05}Q${ex},${ey - s * 1.35} ${ex + s * 0.55},${ey - s * (k > 0 ? 1.2 : 0.95)}" fill="none" ${o(8)}/>` : brows === 'grumpy' ? `<path d="M${ex - k * s * 0.6},${ey - s * 1.15}L${ex + k * s * 0.55},${ey - s * 0.85}" fill="none" ${o(9)}/>` : ''}`;
}).join('');
const cheeks = (x, y, d) => [-1, 1].map((k) => `<ellipse cx="${x + k * d}" cy="${y}" rx="18" ry="10" fill="${C.royalL}" opacity="0.45"/>`).join('');
const grin = (x, y, w, tongue = false) => `<path d="M${x - w},${y}Q${x},${y + w * 0.9} ${x + w},${y}Q${x},${y + w * 0.35} ${x - w},${y}Z" fill="${C.ink}" ${o(7)}/>${tongue ? `<ellipse cx="${x + w * 0.2}" cy="${y + w * 0.5}" rx="${w * 0.38}" ry="${w * 0.3}" fill="${C.royalL}" ${o(6)}/>` : `<path d="M${x - w * 0.35},${y + w * 0.12}l${w * 0.18},${w * 0.3}l${w * 0.15},-${w * 0.28}Z" fill="#fff"/>`}`;
const ballBody = (x, y, r, a = C.white, b = C.lg, c = C.grey) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}" ${o()}/>
  <path d="M${x - r * 0.72},${y + r * 0.55}A${r},${r} 0 0,0 ${x + r * 0.86},${y - r * 0.35}A${r * 0.86},${r * 0.86} 0 0,1 ${x - r * 0.72},${y + r * 0.55}Z" fill="${b}"/>
  <path d="M${x - r * 0.3},${y + r * 0.9}A${r},${r} 0 0,0 ${x + r * 0.9},${y + r * 0.25}A${r * 0.9},${r * 0.9} 0 0,1 ${x - r * 0.3},${y + r * 0.9}Z" fill="${c}"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="none" ${o()}/>${shine(x - r * 0.42, y - r * 0.45, r * 0.24, r * 0.12)}`;
const flame = (x, y, s, outer = C.royal, mid = C.iceD, inner = C.white) => {
  const f = (k, col) => `<path d="M${x},${y + s * k}C${x - s * 1.05 * k},${y + s * k} ${x - s * k},${y - s * 0.1 * k} ${x - s * 0.55 * k},${y - s * 0.65 * k}C${x - s * 0.45 * k},${y - s * 0.1 * k} ${x - s * 0.2 * k},${y} ${x - s * 0.12 * k},${y - s * 0.25 * k}C${x - s * 0.3 * k},${y - s * 0.85 * k} ${x},${y - s * 1.25 * k} ${x + s * 0.22 * k},${y - s * 1.45 * k}C${x + s * 0.15 * k},${y - s * 0.85 * k} ${x + s * 0.5 * k},${y - s * 0.6 * k} ${x + s * 0.58 * k},${y - s * 0.95 * k}C${x + s * 1.1 * k},${y - s * 0.3 * k} ${x + s * 1.1 * k},${y + s * k} ${x},${y + s * k}Z" fill="${col}" ${k === 1 ? o() : ''}/>`;
  return f(1, outer) + f(0.72, mid) + f(0.42, inner);
};
const plank = (x, y, w, h, rot = 0) => `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${C.wood}" ${o(9)}/><rect x="${x + 4}" y="${y + h * 0.6}" width="${w - 8}" height="${h * 0.32}" fill="${C.woodD}" opacity="0.7"/><path d="M${x + 14},${y + h * 0.35}h${w * 0.4}M${x + w * 0.55},${y + h * 0.55}h${w * 0.3}" stroke="${C.woodD}" stroke-width="5" stroke-linecap="round"/><rect x="${x + 6}" y="${y + 4}" width="${w * 0.5}" height="5" rx="2" fill="${C.woodL}"/></g>`;

// ---------- Figuren ----------
const S = {
  // Bösewichte
  spike: () => {
    let spikes = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, x1 = 256 + Math.cos(a - 0.2) * 150, y1 = 262 + Math.sin(a - 0.2) * 150, x2 = 256 + Math.cos(a) * 215, y2 = 262 + Math.sin(a) * 215, x3 = 256 + Math.cos(a + 0.2) * 150, y3 = 262 + Math.sin(a + 0.2) * 150;
      spikes += `<path d="M${x1},${y1}Q${(x1 + x2) / 2 + Math.cos(a + 1.5) * 6},${(y1 + y2) / 2 + Math.sin(a + 1.5) * 6} ${x2},${y2}Q${(x3 + x2) / 2},${(y3 + y2) / 2} ${x3},${y3}Z" fill="${C.lg}" ${o(9)}/><path d="M${256 + Math.cos(a - 0.05) * 185},${262 + Math.sin(a - 0.05) * 185}L${x2},${y2}L${256 + Math.cos(a + 0.05) * 185},${262 + Math.sin(a + 0.05) * 185}Z" fill="${C.royal}"/>`;
    }
    return `${spikes}${ballBody(256, 262, 160, C.white, C.lg, C.grey)}${eyes(256, 236, 34)}${cheeks(256, 296, 92)}<ellipse cx="256" cy="312" rx="20" ry="24" fill="${C.ink}"/>`;
  },
  brute: () => `${[-1, 1].map((k) => `<circle cx="${256 + k * 118}" cy="${110}" r="34" fill="${C.royalL}" ${o()}/><circle cx="${256 + k * 118}" cy="${110}" r="16" fill="${C.royal}"/>`).join('')}
    ${[-1, 1].map((k) => `<ellipse cx="${256 + k * 170}" cy="300" rx="44" ry="62" fill="${C.navyL}" ${o()}/>`).join('')}
    <path d="M256,90C380,90 430,180 430,280C430,390 360,440 256,440C152,440 82,390 82,280C82,180 132,90 256,90Z" fill="${C.navyL}" ${o()}/>
    <path d="M110,330C130,410 190,436 256,436C340,436 400,400 420,320C380,380 140,380 110,330Z" fill="${C.navy}"/>
    ${[[150, 150], [190, 125], [330, 140], [370, 175]].map(([x, y]) => `<path d="M${x},${y}q8,-16 16,0" fill="none" stroke="${C.royalL}" stroke-width="6" stroke-linecap="round"/>`).join('')}
    <ellipse cx="256" cy="320" rx="110" ry="80" fill="${C.royal}" ${o(8)}/>
    ${eyes(256, 226, 34, 0.95, [0.1, 0.12], 'grumpy')}<path d="M226,322Q256,300 286,322" fill="none" ${o(10)}/>
    <path d="M232,318l8,-20l8,20Z M266,318l8,-20l8,20Z" fill="#fff" ${o(4)}/>${shine(170, 160, 34, 14, -40, 0.35)}`,
  blob: () => `<path d="M256,90C370,90 430,190 430,290C430,360 410,400 380,404C360,406 352,380 336,392C318,404 330,432 300,436C270,440 270,410 250,412C226,414 230,440 200,436C170,432 176,404 156,398C128,392 92,380 86,320C76,210 140,90 256,90Z" fill="${C.ice}" fill-opacity="0.92" ${o()}/>
    <path d="M110,330C140,400 330,420 400,350C390,390 300,410 250,404C190,400 120,380 110,330Z" fill="${C.iceD}" opacity="0.7"/>
    ${shine(170, 150, 40, 18, -40)}${shine(140, 200, 12, 8, -40)}
    <ellipse cx="256" cy="230" rx="72" ry="80" fill="#fff" ${o(10)}/><circle cx="272" cy="242" r="40" fill="${C.ink}"/><circle cx="256" cy="226" r="14" fill="#fff"/>
    <path d="M190,150Q256,120 322,150" fill="none" ${o(10)}/>${grin(256, 330, 50, true)}`,
  dart: () => `${[[-0.45, 0.6], [0, 0.95], [0.45, 0.6]].map(([oy, len]) => `<path d="M${200},${256 + oy * 120}C${130},${256 + oy * 140} ${90},${256 + oy * 110} ${200 - len * 180},${256 + oy * 170}" fill="none" stroke="${C.iceL}" stroke-width="22" stroke-linecap="round"/><path d="M${200},${256 + oy * 120}C${130},${256 + oy * 140} ${90},${256 + oy * 110} ${200 - len * 180},${256 + oy * 170}" fill="none" stroke="${C.ice}" stroke-width="8" stroke-linecap="round"/>`).join('')}
    <path d="M150,170C210,110 330,100 400,170C450,220 440,320 380,360C320,404 210,400 160,340C190,320 150,300 120,300C150,280 140,250 110,240C140,230 140,200 150,170Z" fill="${C.white}" ${o()}/>
    <path d="M170,330C220,390 330,390 390,340C350,370 230,370 170,330Z" fill="${C.ice}"/>
    ${shine(300, 150, 40, 14, -10)}${eyes(316, 236, 30, 0.95, [0.3, 0.05], 'cheeky')}<path d="M296,300Q326,320 356,296" fill="none" ${o(9)}/>`,
  crawler: () => `${[0, 1, 2, 3].map((i) => [-1, 1].map((k) => {
      const y = 200 + i * 50, kx = 256 + k * 190, fx = 256 + k * 225;
      return `<path d="M${256 + k * 90},${y}Q${kx},${y - 70} ${fx},${y + 40}" fill="none" ${o(28)}/><path d="M${256 + k * 90},${y}Q${kx},${y - 70} ${fx},${y + 40}" fill="none" stroke="${C.navyL}" stroke-width="12" stroke-linecap="round"/>
        <path d="M${fx - 22},${y + 40}h44q8,16 -6,20h-38q-10,-4 0,-20Z" fill="#fff" ${o(7)}/><path d="M${fx - 18},${y + 54}h36" stroke="${C.royal}" stroke-width="5"/>`;
    }).join('')).join('')}
    <path d="M256,140${Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 128 : 140; return `L${(256 + Math.cos(a) * r).toFixed(1)},${(270 + Math.sin(a) * r * 0.92).toFixed(1)}`; }).join('')}Z" fill="${C.navyL}" ${o()}/>
    <ellipse cx="256" cy="300" rx="96" ry="60" fill="${C.navy}"/>${eyes(256, 250, 38, 0.95, [0.05, 0.12], 'none')}${cheeks(256, 300, 86)}<path d="M236,318Q256,334 276,318" fill="none" ${o(8)}/>`,
  saw: () => {
    let blades = '';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, b = a + Math.PI / 4;
      blades += `<path d="M256,262L${256 + Math.cos(a) * 150},${262 + Math.sin(a) * 150}Q${256 + Math.cos(a + 0.35) * 215},${262 + Math.sin(a + 0.35) * 215} ${256 + Math.cos(b) * 165},${262 + Math.sin(b) * 165}Z" fill="${i % 2 ? C.white : C.iceL}" ${o(10)}/>`;
    }
    return `${blades}<circle cx="256" cy="262" r="120" fill="${C.white}" ${o()}/><path d="M256,262m-90,0a90,90 0 0,1 150,-60M256,262m60,40a80,80 0 0,1 -120,20" fill="none" stroke="${C.ice}" stroke-width="12" stroke-linecap="round"/>${eyes(256, 244, 30, 0.95, [0.1, 0.1], 'cheeky')}${grin(256, 300, 38)}`;
  },
  // Figuren
  keeper: () => `<rect x="150" y="360" width="80" height="100" rx="26" fill="${C.white}" ${o()}/><rect x="282" y="360" width="80" height="100" rx="26" fill="${C.white}" ${o()}/>
    ${[0, 1, 2].map((i) => `<path d="M160,${384 + i * 24}h60M292,${384 + i * 24}h60" stroke="${C.grey}" stroke-width="6"/>`).join('')}
    <path d="M150,250h212l16,120h-244Z" fill="${C.navy}" ${o()}/><path d="M160,260h192l10,90h-212Z" fill="${C.royal}"/><path d="M200,260h112v60h-112Z" fill="${C.white}" ${o(7)}/>
    <ellipse cx="116" cy="320" rx="56" ry="72" fill="${C.white}" ${o()}/><ellipse cx="396" cy="320" rx="56" ry="72" fill="${C.white}" ${o()}/><path d="M86,300h60M366,300h60" stroke="${C.grey}" stroke-width="6"/>
    <circle cx="256" cy="166" r="92" fill="${C.navy}" ${o()}/><path d="M184,150h144v70q-72,40 -144,0Z" fill="${C.lg}" ${o(8)}/>
    ${[-48, -16, 16, 48].map((x) => `<path d="M${256 + x},150v70" stroke="${C.greyD}" stroke-width="6"/>`).join('')}<path d="M184,178h144M184,204h144" stroke="${C.greyD}" stroke-width="6"/>
    ${shine(212, 104, 28, 12, -20, 0.8)}<path d="M226,196q30,16 60,0" fill="none" stroke="${C.ink}" stroke-width="6"/>`,
  defender: () => `<path d="M236,190v-6" ${o()}/><path d="M188,380l-20,80M324,380l20,80" ${o(30)}/><path d="M188,380l-20,80M324,380l20,80" stroke="${C.lg}" stroke-width="16" stroke-linecap="round"/>
    <path d="M166,470h-30M346,470h30" ${o(18)}/><path d="M170,300h172l12,100h-196Z" fill="${C.white}" ${o()}/><path d="M176,300h160l4,40h-168Z" fill="${C.navy}"/>
    <path d="M176,190h160l18,120h-196Z" fill="${C.navy}" ${o()}/><path d="M236,190h40v120h-40Z" fill="${C.white}"/><path d="M176,190h160l18,120h-196Z" fill="none" ${o()}/>
    <path d="M182,214q-60,80 -20,170" fill="none" ${o(30)}/><path d="M182,214q-60,80 -20,170" fill="none" stroke="${C.navyL}" stroke-width="16" stroke-linecap="round"/>
    <path d="M330,214q60,80 20,170" fill="none" ${o(30)}/><path d="M330,214q60,80 20,170" fill="none" stroke="${C.navyL}" stroke-width="16" stroke-linecap="round"/>
    <path d="M140,388L380,410" ${o(26)}/><path d="M140,388L380,410" stroke="${C.ink}" stroke-width="12" stroke-linecap="round"/><path d="M380,410q36,4 34,-28" fill="none" ${o(30)}/><path d="M380,410q36,4 34,-28" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/>
    <circle cx="256" cy="130" r="72" fill="${C.lg}" ${o()}/><path d="M184,120q0,-66 72,-66t72,66q-30,-26 -72,-26t-72,26Z" fill="${C.navy}" ${o(8)}/>
    <ellipse cx="230" cy="138" rx="9" ry="12" fill="${C.ink}"/><ellipse cx="282" cy="138" rx="9" ry="12" fill="${C.ink}"/><path d="M238,166q18,12 36,0" fill="none" ${o(7)}/>`,
  // Sammeln und Extras
  star: () => `<path d="${star5(256, 270, 205, 96)}" fill="${C.white}" ${o(14)}/><path d="${star5(256, 270, 205, 96)}" fill="none" stroke="${C.royal}" stroke-width="10" transform="translate(0,0) scale(1)" opacity="0"/>
    <path d="M256,270L256,65L310,212L456,207L340,297Z" fill="${C.silver}" opacity="0.8"/><path d="${star5(256, 270, 205, 96)}" fill="none" ${o(14)}/><path d="${star5(256, 270, 172, 80)}" fill="none" stroke="${C.royal}" stroke-width="8" stroke-linejoin="round"/>${shine(200, 200, 30, 12)}${sparkle(410, 110, 30)}`,
  gem: () => `<path d="M150,150h212l72,90l-178,200l-178,-200Z" fill="${C.ice}" ${o(13)}/><path d="M150,150l40,90h132l40,-90M78,240h356M190,240l66,200l66,-200" fill="none" ${o(9)}/>
    <path d="M190,240l66,200l-178,-200Z" fill="${C.royalL}"/><path d="M362,150l72,90h-112Z" fill="${C.royal}"/><path d="M322,240l-66,200l178,-200Z" fill="${C.royalD}"/><path d="M150,150l40,90h132l40,-90Z" fill="${C.iceL}"/>
    <path d="M150,150h212l72,90l-178,200l-178,-200Z" fill="none" ${o(13)}/>${shine(214, 180, 28, 10, 0)}${sparkle(400, 120, 28)}${sparkle(120, 340, 18)}`,
  coin: () => `<ellipse cx="256" cy="282" rx="190" ry="160" fill="${C.greyD}" ${o()}/><ellipse cx="256" cy="256" rx="190" ry="160" fill="${C.silver}" ${o()}/><ellipse cx="256" cy="256" rx="150" ry="124" fill="${C.silverL}" ${o(8)}/>
    <path d="M206,190l60,120q10,20 34,12" fill="none" stroke="${C.greyD}" stroke-width="18" stroke-linecap="round"/><circle cx="320" cy="300" r="20" fill="${C.white}" ${o(7)}/>${shine(170, 190, 40, 16, -30)}${sparkle(420, 120, 24)}`,
  shield: () => `<path d="M100,110L412,110C418,260 380,370 256,450C132,370 94,260 100,110Z" fill="${C.royal}" ${o(14)}/><path d="M128,136L384,136C388,256 356,350 256,416C156,350 124,256 128,136Z" fill="none" stroke="#fff" stroke-width="14"/>
    <path d="M256,136V416C156,350 124,256 128,136Z" fill="${C.royalL}" opacity="0.5"/><path d="${star5(256, 262, 74, 34)}" fill="#fff" ${o(9)}/>${shine(170, 170, 30, 12, -40)}`,
  snowflake: () => `${[0, 1, 2, 3, 4, 5].map((i) => `<g transform="rotate(${i * 60} 256 256)"><path d="M256,256V66M256,110l-36,-34M256,110l36,-34M256,170l-46,-40M256,170l46,-40" fill="none" ${o(36)}/></g>`).join('')}
    ${[0, 1, 2, 3, 4, 5].map((i) => `<g transform="rotate(${i * 60} 256 256)"><path d="M256,256V66M256,110l-36,-34M256,110l36,-34M256,170l-46,-40M256,170l46,-40" fill="none" stroke="${i % 2 ? C.iceL : C.white}" stroke-width="18" stroke-linecap="round"/></g>`).join('')}
    <path d="M256,206l44,25v50l-44,25l-44,-25v-50Z" fill="${C.ice}" ${o(9)}/>${sparkle(400, 110, 22)}${sparkle(110, 390, 18)}`,
  clock: () => `${[-1, 1].map((k) => `<circle cx="${256 + k * 112}" cy="112" r="50" fill="${C.royal}" ${o()}/><path d="M${256 + k * 70},150l${k * 24},-26" ${o(10)}/>`).join('')}
    <path d="M170,420l-30,40M342,420l30,40" ${o(20)}/><circle cx="256" cy="282" r="170" fill="${C.royal}" ${o()}/><circle cx="256" cy="282" r="134" fill="${C.white}" ${o(9)}/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${256 + Math.sin(a) * 110}" cy="${282 - Math.cos(a) * 110}" r="${i % 3 ? 5 : 9}" fill="${C.navy}"/>`; }).join('')}
    <path d="M256,282L196,248M256,282L332,226" ${o(14)}/><circle cx="256" cy="282" r="14" fill="${C.ink}"/>${shine(186, 196, 34, 14, -40)}`,
  boost: () => `<rect x="76" y="76" width="360" height="360" rx="70" fill="${C.royal}" ${o(14)}/><rect x="96" y="96" width="320" height="320" rx="54" fill="none" stroke="${C.royalL}" stroke-width="10"/>
    ${[0, 1, 2].map((i) => `<path d="M156,${330 - i * 80}L256,${250 - i * 80}L356,${330 - i * 80}" fill="none" ${o(54)}/><path d="M156,${330 - i * 80}L256,${250 - i * 80}L356,${330 - i * 80}" fill="none" stroke="${i === 2 ? '#fff' : i === 1 ? C.iceL : C.ice}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}${shine(140, 130, 40, 12, -40, 0.5)}`,
  orb: () => `${ballBody(256, 256, 190, C.white, C.lg, C.grey)}<circle cx="256" cy="256" r="120" fill="none" stroke="${C.grey}" stroke-width="14"/>${shine(190, 180, 46, 22)}`,
  'orb-split': () => `${ballBody(256, 256, 190, C.white, C.lg, C.grey)}<circle cx="256" cy="256" r="120" fill="none" stroke="${C.grey}" stroke-width="14"/>
    <path d="M256,66l-18,60l28,40l-24,60l26,50l-20,56l22,70l-14,40" fill="none" ${o(14)}/><path d="M246,78l14,40" stroke="#fff" stroke-width="6" stroke-linecap="round"/>${shine(176, 180, 40, 20)}`,
  // Klötze
  brick: () => `<rect x="40" y="176" width="432" height="180" rx="40" fill="${C.grey}" ${o(14)}/><rect x="40" y="156" width="432" height="180" rx="40" fill="${C.white}" ${o(14)}/>
    <rect x="62" y="176" width="388" height="40" rx="18" fill="${C.lg}" opacity="0.9"/><rect x="70" y="280" width="372" height="38" rx="18" fill="${C.lg}"/>${shine(130, 186, 40, 10, 0)}`,
  'brick-hard': () => `<rect x="40" y="176" width="432" height="180" rx="40" fill="${C.grey}" ${o(14)}/><rect x="40" y="156" width="432" height="180" rx="40" fill="${C.white}" ${o(14)}/><rect x="70" y="280" width="372" height="38" rx="18" fill="${C.lg}"/>
    ${[[40, 156, 1, 1], [472, 156, -1, 1], [40, 336, 1, -1], [472, 336, -1, -1]].map(([x, y, sx, sy]) => `<path d="M${x},${y + sy * 70}V${y + sy * 30}q0,${-sy * 30} ${sx * 30},${-sy * 30}H${x + sx * 70}l${-sx * 0},${sy * 26}H${x + sx * 30}V${y + sy * 70}Z" fill="${C.silver}" ${o(8)}/><circle cx="${x + sx * 22}" cy="${y + sy * 22}" r="7" fill="${C.greyD}"/>`).join('')}
    ${[160, 256, 352].map((x) => `<circle cx="${x}" cy="174" r="8" fill="${C.grey}" ${o(4)}/><circle cx="${x}" cy="318" r="8" fill="${C.grey}" ${o(4)}/>`).join('')}${shine(150, 196, 36, 9, 0)}`,
  'brick-star': () => `<rect x="40" y="176" width="432" height="180" rx="40" fill="${C.grey}" ${o(14)}/><rect x="40" y="156" width="432" height="180" rx="40" fill="${C.white}" ${o(14)}/><rect x="70" y="280" width="372" height="38" rx="18" fill="${C.lg}"/>
    <path d="${star5(256, 250, 76, 34)}" fill="${C.silver}" ${o(10)}/><path d="${star5(256, 250, 76, 34)}" fill="none" stroke="#fff" stroke-width="4" transform="translate(256 250) scale(0.6) translate(-256 -250)"/>${sparkle(130, 214, 18)}${sparkle(384, 214, 22)}${sparkle(410, 300, 14)}`,
  ball: () => `${ballBody(256, 256, 150)}${shine(206, 196, 30, 14)}`,
  fireball: () => `<path d="M140,330C70,370 40,420 30,470C90,430 150,420 200,400Z" fill="${C.iceL}" ${o(9)}/><path d="M120,290C70,300 40,330 20,360C80,350 120,350 170,340Z" fill="${C.ice}" ${o(8)}/>${flame(270, 240, 190)}${ballBody(290, 300, 92)}`,
  paddle: () => `<rect x="30" y="226" width="452" height="96" rx="48" fill="${C.royalD}" ${o(14)}/><rect x="30" y="206" width="452" height="96" rx="48" fill="${C.royal}" ${o(14)}/><rect x="56" y="222" width="400" height="18" rx="9" fill="#fff" opacity="0.9"/>
    <path d="M236,236v40q0,16 24,16" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><circle cx="280" cy="284" r="10" fill="#fff"/>`,
  // Hindernisse
  rock: () => `<path d="M70,380L100,230L180,150L300,140L400,200L450,330L420,400Z" fill="${C.stone}" ${o(14)}/><path d="M100,230L180,150L230,200L170,260Z M300,140L400,200L330,220Z" fill="${C.stoneL}"/><path d="M70,380L420,400L400,340L120,330Z" fill="${C.stoneD}"/>
    <path d="M200,330l30,-60l-20,-40l36,-50M330,250l-40,40l10,40" fill="none" ${o(8)}/><path d="M70,380L100,230L180,150L300,140L400,200L450,330L420,400Z" fill="none" ${o(14)}/>
    <ellipse cx="90" cy="430" rx="26" ry="16" fill="${C.stone}" ${o(8)}/><ellipse cx="450" cy="440" rx="20" ry="13" fill="${C.stoneL}" ${o(7)}/>`,
  wood: () => `${plank(80, 300, 352, 70)}${plank(80, 220, 352, 70)}${plank(80, 140, 352, 70)}
    ${[150, 362].map((x) => `<rect x="${x - 18}" y="128" width="36" height="256" rx="8" fill="${C.silver}" ${o(9)}/><circle cx="${x}" cy="160" r="6" fill="${C.greyD}"/><circle cx="${x}" cy="352" r="6" fill="${C.greyD}"/>`).join('')}`,
  ice: () => `<path d="M120,180L256,110L392,180V340L256,410L120,340Z" fill="${C.ice}" fill-opacity="0.85" ${o(14)}/><path d="M120,180L256,250L392,180L256,110Z" fill="${C.iceL}"/><path d="M256,250L392,180V340L256,410Z" fill="${C.iceD}" fill-opacity="0.8"/>
    <path d="M120,180L256,250L392,180M256,250V410" fill="none" ${o(9)}/><path d="M150,230l40,20M160,280l30,14M300,300l40,-20" stroke="#fff" stroke-width="7" stroke-linecap="round"/>${sparkle(360, 140, 22)}${sparkle(160, 380, 16)}`,
  brickwall: () => `${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => { const off = r % 2 ? 50 : 0; const x = 40 + off + c * 108 - (r % 2 ? 54 : 0); return x + 100 > 30 && x < 480 ? `<rect x="${Math.max(30, x)}" y="${170 + r * 62}" width="${Math.min(100, 482 - Math.max(30, x), x + 100 - 30)}" height="56" rx="8" fill="${(r + c) % 3 ? C.brick : C.brickL}" ${o(9)}/><rect x="${Math.max(30, x) + 8}" y="${170 + r * 62 + 36}" width="${Math.min(100, 482 - Math.max(30, x), x + 100 - 30) - 16}" height="12" rx="5" fill="${C.brickD}" opacity="0.7"/>` : ''; }).join('')).join('')}
    <rect x="24" y="150" width="464" height="16" rx="8" fill="${C.lg}" ${o(8)}/>`,
  fire: () => `${flame(200, 300, 140)}${flame(330, 310, 120)}${flame(266, 270, 170)}<ellipse cx="256" cy="440" rx="170" ry="26" fill="${C.royalD}" opacity="0.6"/>${sparkle(130, 150, 16)}${sparkle(400, 170, 14)}`,
  // Trümmer
  'chunk-rock': () => `<path d="M120,340L170,180L300,130L390,240L360,370L220,400Z" fill="${C.stone}" ${o(14)}/><path d="M170,180L300,130L270,230L190,250Z" fill="${C.stoneL}"/><path d="M220,400L360,370L330,320L230,340Z" fill="${C.stoneD}"/><path d="M120,340L170,180L300,130L390,240L360,370L220,400Z" fill="none" ${o(14)}/>`,
  'chunk-wood': () => `<path d="M80,300L140,210L420,170L440,230L400,250L430,280L160,330Z" fill="${C.wood}" ${o(13)}/><path d="M140,250L400,212M150,290L380,262" stroke="${C.woodD}" stroke-width="7" stroke-linecap="round"/><path d="M140,210L420,170L425,186L148,226Z" fill="${C.woodL}"/>`,
  'chunk-ice': () => `<path d="M170,420L120,240L250,80L330,200L380,380Z" fill="${C.ice}" fill-opacity="0.9" ${o(13)}/><path d="M250,80L330,200L260,250Z" fill="${C.iceL}"/><path d="M260,250L380,380L170,420Z" fill="${C.iceD}" fill-opacity="0.7"/><path d="M180,250l40,-60" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M170,420L120,240L250,80L330,200L380,380Z" fill="none" ${o(13)}/>${sparkle(370, 130, 18)}`,
  'chunk-brick': () => `<path d="M100,220L360,180L410,240L390,320L330,300L300,340L120,350Z" fill="${C.brick}" ${o(13)}/><path d="M100,220L360,180L366,206L108,246Z" fill="${C.brickL}"/><path d="M120,320L300,316L300,340L120,350Z" fill="${C.brickD}"/><path d="M100,220L360,180L410,240L390,320L330,300L300,340L120,350Z" fill="none" ${o(13)}/>`,
  // Auf dem Feld
  cone: () => `<path d="M90,400h332l-26,50h-280Z" fill="${C.royalD}" ${o(13)}/><path d="M76,380h360v34h-360Z" fill="${C.royal}" ${o(13)}/>
    <path d="M226,80h60l90,300h-240Z" fill="${C.royal}" ${o(13)}/><path d="M256,80h30l90,300h-120Z" fill="${C.royalD}" opacity="0.6"/><path d="M196,210h120l22,74h-164Z" fill="#fff" ${o(9)}/>${shine(232, 140, 8, 34, 16)}`,
  post: () => `<ellipse cx="256" cy="440" rx="80" ry="24" fill="${C.royalD}" ${o(10)}/><rect x="238" y="60" width="36" height="384" rx="18" fill="#fff" ${o(12)}/>
    ${[0, 1, 2, 3].map((i) => `<rect x="238" y="${130 + i * 80}" width="36" height="34" fill="${C.royal}"/>`).join('')}<rect x="238" y="60" width="36" height="384" rx="18" fill="none" ${o(12)}/>
    <path d="M274,74l150,46l-150,52Z" fill="${C.royal}" ${o(11)}/><path d="M274,96l100,30l-100,32Z" fill="${C.royalL}"/><circle cx="256" cy="56" r="20" fill="${C.silver}" ${o(8)}/>`,
  'post-gold': () => `<ellipse cx="256" cy="440" rx="80" ry="24" fill="${C.greyD}" ${o(10)}/><rect x="238" y="60" width="36" height="384" rx="18" fill="${C.silverL}" ${o(12)}/><rect x="256" y="60" width="18" height="384" fill="${C.silver}"/><rect x="238" y="60" width="36" height="384" rx="18" fill="none" ${o(12)}/>
    <path d="M274,74l150,46l-150,52Z" fill="${C.silverL}" ${o(11)}/><path d="${star5(326, 122, 26, 12)}" fill="${C.royal}" ${o(5)}/><circle cx="256" cy="56" r="22" fill="#fff" ${o(8)}/>${sparkle(170, 140, 24)}${sparkle(170, 300, 16)}${sparkle(400, 260, 20)}`,
  cloud: () => `<path d="M110,330a70,70 0 0,1 30,-130a90,90 0 0,1 150,-50a80,80 0 0,1 120,60a70,70 0 0,1 -20,120Z" fill="${C.greyD}" ${o(14)}/><path d="M130,320a60,60 0 0,1 20,-100a80,80 0 0,1 130,-40a70,70 0 0,1 100,50" fill="none" stroke="${C.grey}" stroke-width="14" stroke-linecap="round"/>
    <path d="M190,330l-30,60h30l-20,60l60,-80h-30l20,-40Z" fill="#fff" ${o(9)}/><path d="M330,330l-24,44h24l-14,44l46,-60h-24l16,-28Z" fill="${C.iceL}" ${o(8)}/>
    ${eyes(256, 246, 26, 1.1, [0, 0.1], 'grumpy')}<path d="M226,300Q256,286 286,300" fill="none" ${o(9)}/>`,
  bullseye: () => `<ellipse cx="256" cy="268" rx="210" ry="180" fill="${C.royalD}" ${o(14)}/><ellipse cx="256" cy="256" rx="210" ry="180" fill="#fff" ${o(14)}/><ellipse cx="256" cy="256" rx="160" ry="136" fill="${C.royal}" ${o(9)}/><ellipse cx="256" cy="256" rx="108" ry="92" fill="#fff" ${o(9)}/><ellipse cx="256" cy="256" rx="56" ry="48" fill="${C.royal}" ${o(9)}/><ellipse cx="256" cy="256" rx="20" ry="17" fill="${C.ink}"/>`,
  rocket: () => `<path d="M256,300V470" ${o(18)}/><path d="M256,300V470" stroke="${C.woodL}" stroke-width="8" stroke-linecap="round"/>
    <path d="M206,330l-50,50v-60l50,-40Z M306,330l50,50v-60l-50,-40Z" fill="${C.royal}" ${o(11)}/>
    <path d="M206,130q0,-60 50,-90q50,30 50,90v200h-100Z" fill="#fff" ${o(13)}/>${[0, 1, 2].map((i) => `<path d="M206,${150 + i * 60}h100v26h-100Z" fill="${C.royal}"/>`).join('')}<path d="M206,130q0,-60 50,-90q50,30 50,90v200h-100Z" fill="none" ${o(13)}/>
    <path d="M206,330h100l-12,22h-76Z" fill="${C.navy}" ${o(9)}/><path d="M246,352l10,30l10,-30" fill="${C.iceL}" ${o(6)}/>${shine(232, 110, 7, 30, 10)}`,
  comet: () => `<path d="M330,180C250,230 160,330 50,470C190,380 290,300 360,250Z" fill="${C.iceL}" ${o(12)}/><path d="M330,190C270,240 190,330 110,430C210,360 280,300 350,240Z" fill="${C.ice}"/>
    ${sparkle(150, 380, 14)}${sparkle(220, 330, 10)}${sparkle(100, 430, 10)}<path d="${star5(370, 180, 90, 42, -60)}" fill="#fff" ${o(12)}/>${shine(352, 156, 16, 8)}`,
};

export const SPRITE_IDS = Object.keys(S);

/** Eine Figur als SVG (512 × 512, durchsichtig). */
export function spriteSVG(id) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><g transform="translate(256 256) scale(0.9) translate(-256 -256)">${S[id]()}</g></svg>`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const outDir = join(root, 'assets/sprites');
  const tmp = join(root, '.sprites-tmp');
  mkdirSync(outDir, { recursive: true });
  mkdirSync(tmp, { recursive: true });
  const { createRequire } = await import('node:module');
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  for (const id of SPRITE_IDS) {
    await page.setContent(`<html><body style="margin:0;background:transparent">${spriteSVG(id)}</body></html>`);
    await page.screenshot({ path: join(tmp, `${id}.png`), omitBackground: true, clip: { x: 0, y: 0, width: 512, height: 512 } });
  }
  await browser.close();
  const preview = process.argv.includes('--vorschau') ? join(root, 'sprites-vorschau.png') : '';
  execFileSync('python3', ['-I', '-c', `
import sys, os
from PIL import Image
src, dst, prev, ids = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
for i in ids:
    Image.open(os.path.join(src, i + '.png')).resize((256, 256), Image.LANCZOS).save(os.path.join(dst, i + '.webp'), 'WEBP', quality=90, method=6)
if prev:
    cols = 8; rows = (len(ids) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * 200, rows * 200), (5, 10, 26, 255))
    for k, i in enumerate(ids):
        sheet.alpha_composite(Image.open(os.path.join(src, i + '.png')).resize((190, 190)), ((k % cols) * 200 + 5, (k // cols) * 200 + 5))
    sheet.save(prev)
for i in ids: os.remove(os.path.join(src, i + '.png'))
os.rmdir(src)
`, tmp, outDir, preview, SPRITE_IDS.join(',')]);
  console.log(`${SPRITE_IDS.length} Figuren gerendert.`);
}
