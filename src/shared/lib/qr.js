/** A small QR code writer: bytes, error correction M, versions 1 to 9 (up to 180 characters). Returns rows of booleans (true = dark), or null when the text is too long. */
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22]; // check bytes of each block
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5];
const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
const rawBytes = (v) => { let bits = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; bits -= (25 * n - 10) * n - 55; if (v >= 7) bits -= 36; } return Math.floor(bits / 8); };

const EXP = new Uint8Array(512); const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i += 1) { EXP[i] = x; EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const times = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function checkBytes(data, count) {
  let poly = [1]; for (let i = 0; i < count; i += 1) poly = [...poly, 0].map((value, at) => value ^ (at ? times(poly[at - 1], EXP[i]) : 0));
  const rest = [...data, ...Array(count).fill(0)];
  for (let i = 0; i < data.length; i += 1) { const factor = rest[i]; if (factor) poly.forEach((value, at) => { rest[i + at] ^= times(value, factor); }); }
  return rest.slice(data.length);
}

function codewords(bytes, version) {
  const total = rawBytes(version); const blocks = BLOCKS[version]; const ecc = ECC[version]; const room = total - ecc * blocks;
  if (bytes.length + 2 > room) return null;
  const bits = [4, bytes.length].flatMap((value, at) => (at ? [...value.toString(2).padStart(8, '0')] : [...value.toString(2).padStart(4, '0')])).concat(bytes.flatMap((byte) => [...byte.toString(2).padStart(8, '0')]));
  bits.push(...'0'.repeat(Math.min(4, room * 8 - bits.length))); while (bits.length % 8) bits.push('0');
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0; data.length < room; pad += 1) data.push(pad % 2 ? 17 : 236);
  const short = Math.floor(room / blocks); const longFrom = blocks - (room % blocks); const parts = []; let at = 0;
  for (let i = 0; i < blocks; i += 1) { const size = short + (i >= longFrom ? 1 : 0); const part = data.slice(at, at + size); at += size; parts.push({ part, check: checkBytes(part, ecc) }); }
  const out = [];
  for (let i = 0; i <= short; i += 1) for (const { part } of parts) if (i < part.length) out.push(part[i]);
  for (let i = 0; i < ecc; i += 1) for (const { check } of parts) out.push(check[i]);
  return out;
}

const MASKS = [(x, y) => (x + y) % 2 === 0, (_x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];

function draw(version, words, mask) {
  const size = version * 4 + 17; const grid = Array.from({ length: size }, () => Array(size).fill(false)); const fixed = Array.from({ length: size }, () => Array(size).fill(false));
  const set = (x, y, dark) => { if (x >= 0 && y >= 0 && x < size && y < size) { grid[y][x] = dark; fixed[y][x] = true; } };
  for (let i = 0; i < size; i += 1) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) { const ring = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, ring !== 2 && ring !== 4); }
  const spots = ALIGN[version]; const last = spots.length - 1;
  spots.forEach((cx, i) => spots.forEach((cy, j) => { if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  let rest = mask; for (let i = 0; i < 10; i += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537); // level M is 00
  const format = ((mask << 10) | rest) ^ 0x5412; const bit = (value, i) => ((value >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i += 1) set(8, i, bit(format, i));
  set(8, 7, bit(format, 6)); set(8, 8, bit(format, 7)); set(7, 8, bit(format, 8));
  for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(format, i));
  for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(format, i));
  for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(format, i));
  set(8, size - 8, true);
  if (version >= 7) { let left = version; for (let i = 0; i < 12; i += 1) left = (left << 1) ^ ((left >>> 11) * 0x1f25); const info = (version << 12) | left; for (let i = 0; i < 18; i += 1) { const a = size - 11 + (i % 3); const b = Math.floor(i / 3); set(a, b, bit(info, i)); set(b, a, bit(info, i)); } }
  let at = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) for (let j = 0; j < 2; j += 1) {
      const x = right - j; const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
      if (!fixed[y][x]) { grid[y][x] = (at < words.length * 8 && bit(words[at >>> 3], 7 - (at & 7))) !== MASKS[mask](x, y); at += 1; }
    }
  }
  return grid;
}

/** How hard a pattern is to scan: long runs, squares, shapes like a corner mark, too much of one colour. */
function penalty(grid) {
  const size = grid.length; let score = 0; let dark = 0;
  const lines = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))].map((line) => line.map((cell) => (cell ? '1' : '0')).join(''));
  for (const line of lines) { for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2; for (let i = 0; i + 11 <= size; i += 1) { const part = line.slice(i, i + 11); if (part === '10111010000' || part === '00001011101') score += 40; } }
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) { if (grid[y][x]) dark += 1; if (x && y && grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) score += 3; }
  return score + Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
}

export function qrMatrix(text, forcedMask) {
  const bytes = [...new TextEncoder().encode(text)];
  for (let version = 1; version <= 9; version += 1) {
    const words = codewords(bytes, version);
    if (words) return (forcedMask === undefined ? MASKS.map((_, mask) => draw(version, words, mask)) : [draw(version, words, forcedMask)]).map((grid) => ({ grid, score: penalty(grid) })).sort((a, b) => a.score - b.score)[0].grid;
  }
  return null;
}
