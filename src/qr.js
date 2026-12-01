// QR-Code aus einem Text (z. B. einem Spendenlink), ohne fremde Bibliothek.
// Byte-Modus, Fehlerkorrektur M, Versionen 1 bis 10 (bis rund 210 Zeichen) – reichlich für einen Link.
// qrMatrix(text) liefert ein Quadrat aus true/false (true = dunkles Feld).

// je Version: Fehlerkorrektur-Bytes je Block, dann Blöcke als [Anzahl, Datenbytes]
const BLOCKS = [null,
  [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]],
  [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]],
];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

// Rechnen im Körper GF(256) für die Fehlerkorrektur (Reed-Solomon)
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function errorBytes(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array(gen.length + 1).fill(0);
    gen.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= mul(g, EXP[i]); });
    gen = next;
  }
  const rem = new Array(n).fill(0);
  for (const d of data) {
    const f = d ^ rem.shift();
    rem.push(0);
    for (let j = 0; j < n; j++) rem[j] ^= mul(gen[j + 1], f);
  }
  return rem;
}

const dataBytes = (v) => BLOCKS[v].slice(1).reduce((n, [count, size]) => n + count * size, 0);

/** Text → Folge aller Codewörter (Daten und Fehlerkorrektur, verschränkt) samt Version. */
function codewords(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1;
  while (v <= 10 && bytes.length + (v < 10 ? 2 : 3) > dataBytes(v)) v++;
  if (v > 10) throw new Error('Text zu lang für den QR-Code');
  const bits = [];
  const push = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push((value >> i) & 1); };
  push(4, 4);
  push(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  const cap = dataBytes(v) * 8;
  push(0, Math.min(4, cap - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; data.length < cap / 8; i++) data.push(i % 2 ? 0x11 : 0xec);
  // in Blöcke teilen, je Block Fehlerkorrektur anhängen, dann spaltenweise verschränken
  const [ec, ...groups] = BLOCKS[v];
  const blocks = [];
  let at = 0;
  for (const [count, size] of groups) for (let i = 0; i < count; i++) { blocks.push(data.slice(at, at + size)); at += size; }
  const ecs = blocks.map((b) => errorBytes(b, ec));
  const out = [];
  for (let i = 0; i < Math.max(...blocks.map((b) => b.length)); i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const e of ecs) out.push(e[i]);
  return { v, out };
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** Rest der Division durch ein Prüfpolynom (BCH), für Format- und Versionsangabe. */
function bch(value, poly, bits) {
  let x = value << bits;
  const top = 31 - Math.clz32(poly);
  for (let i = 31 - Math.clz32(x); i >= top; i = 31 - Math.clz32(x)) x ^= poly << (i - top);
  return (value << bits) | x;
}

function build(v, words, mask) {
  const n = 17 + 4 * v;
  const m = Array.from({ length: n }, () => new Array(n).fill(false));
  const fixed = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (r, c, dark) => { m[r][c] = dark; fixed[r][c] = true; };
  // drei Suchmuster mit hellem Rand
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(rr, cc, ring <= 1 || ring === 3);
    }
  }
  // Ausrichtungsmuster
  for (const r0 of ALIGN[v]) for (const c0 of ALIGN[v]) {
    if (fixed[r0][c0]) continue;
    for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(r0 + r, c0 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  }
  // Taktlinien und das eine immer dunkle Feld
  for (let i = 8; i < n - 8; i++) { if (!fixed[6][i]) set(6, i, i % 2 === 0); if (!fixed[i][6]) set(i, 6, i % 2 === 0); }
  set(n - 8, 8, true);
  // Plätze für Format- und Versionsangabe freihalten
  for (let i = 0; i < 9; i++) { if (!fixed[8][i]) set(8, i, false); if (!fixed[i][8]) set(i, 8, false); }
  for (let i = 0; i < 8; i++) { set(8, n - 1 - i, false); set(n - 1 - i, 8, m[n - 1 - i][8]); }
  if (v >= 7) {
    const info = bch(v, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const dark = ((info >> i) & 1) === 1, a = Math.floor(i / 3), b = n - 11 + (i % 3);
      set(a, b, dark); set(b, a, dark);
    }
  }
  // Daten im Zickzack von rechts unten nach oben, Maske gleich mit anwenden
  const bits = words.flatMap((w) => Array.from({ length: 8 }, (_, i) => (w >> (7 - i)) & 1));
  let k = 0, up = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < n; i++) {
      const r = up ? n - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (fixed[r][c]) continue;
        const bit = k < bits.length ? bits[k] === 1 : false;
        k++;
        m[r][c] = bit !== MASKS[mask](r, c);
      }
    }
    up = !up;
  }
  // Formatangabe: Fehlerkorrektur M (Bits 00) und die Maske
  const format = bch(mask, 0x537, 10) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const dark = ((format >> i) & 1) === 1;
    // rund um das Suchmuster oben links
    if (i < 6) m[i][8] = dark; else if (i < 8) m[i + 1][8] = dark; else m[8][14 - i + (i > 8 ? 0 : 1)] = dark;
    // zweite Kopie: unten links und oben rechts
    if (i < 8) m[8][n - 1 - i] = dark; else m[n - 15 + i][8] = dark;
  }
  return m;
}

/** Strafpunkte einer fertigen Matrix nach den vier Regeln des Standards (weniger ist besser). */
function penalty(m) {
  const n = m.length;
  let p = 0;
  const lines = [...m, ...m[0].map((_, c) => m.map((row) => row[c]))];
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && line[i] === line[i - 1]) run++;
      else { if (run >= 5) p += run - 2; run = 1; }
    }
    const s = line.map((d) => (d ? '1' : '0')).join('');
    for (let i = 0; i + 11 <= n; i++) {
      const part = s.slice(i, i + 11);
      if (part === '10111010000' || part === '00001011101') p += 40;
    }
  }
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
    if (m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) p += 3;
  }
  const dark = m.flat().filter(Boolean).length;
  p += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  return p;
}

/** QR-Code als Matrix. mask (0..7) nur für Tests; sonst wird die beste Maske gewählt. */
export function qrMatrix(text, mask = null) {
  const { v, out } = codewords(text);
  if (mask != null) return build(v, out, mask);
  let best = null;
  for (let i = 0; i < 8; i++) {
    const m = build(v, out, i), p = penalty(m);
    if (!best || p < best.p) best = { m, p };
  }
  return best.m;
}

/** QR-Code als SVG-Text (dunkel auf hell, mit dem vorgeschriebenen hellen Rand von vier Feldern). */
export function qrSvg(text) {
  const m = qrMatrix(text), n = m.length, q = 4;
  let d = '';
  m.forEach((row, r) => row.forEach((dark, c) => { if (dark) d += `M${c + q} ${r + q}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
