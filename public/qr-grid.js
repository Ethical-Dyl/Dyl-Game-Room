'use strict';
// A byte-mode version 4-L QR symbol. Its single Reed–Solomon block holds a local URL.
function qrGrid(value) {
  const bytes = new TextEncoder().encode(value);
  if (bytes.length > 78) throw Error('Join URL is too long.');
  const bits = [];
  const add = (v, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1);
  };
  add(4, 4);
  add(bytes.length, 8);
  for (const b of bytes) add(b, 8);
  add(0, Math.min(4, 640 - bits.length));
  while (bits.length % 8) bits.push(0);
  const words = [];
  for (let i = 0; i < bits.length; i += 8)
    words.push(bits.slice(i, i + 8).reduce((v, b) => v * 2 + b, 0));
  for (let i = 0; words.length < 80; i++) words.push(i % 2 ? 17 : 236);
  function mul(a, b) {
    let z = 0;
    while (b) {
      if (b & 1) z ^= a;
      a = (a << 1) ^ ((a & 128) ? 285 : 0);
      b >>>= 1;
    }
    return z;
  }
  let generator = [1], power = 1;
  for (let i = 0; i < 20; i++) {
    const out = Array(generator.length + 1).fill(0);
    generator.forEach((v, j) => {
      out[j] ^= v;
      out[j + 1] ^= mul(v, power);
    });
    generator = out;
    power = mul(power, 2);
  }
  const ecc = Array(20).fill(0);
  for (const word of words) {
    const top = word ^ ecc.shift();
    ecc.push(0);
    for (let j = 0; j < 20; j++) ecc[j] ^= mul(generator[j + 1], top);
  }
  const all = [...words, ...ecc];
  const n = 33, grid = Array.from({length: n}, () => Array(n).fill(null));
  const put = (x, y, v) => {
    if (x >= 0 && y >= 0 && x < n && y < n) grid[y][x] = v ? 1 : 0;
  };
  function finder(cx, cy) {
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y));
        put(cx + x, cy + y, d !== 2 && d !== 4);
      }
  }
  finder(3, 3);
  finder(n - 4, 3);
  finder(3, n - 4);
  for (let i = 8; i < n - 8; i++) {
    put(i, 6, i % 2 === 0);
    put(6, i, i % 2 === 0);
  }
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) put(26 + x, 26 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const fmt = 0x77c4, bit = i => ((fmt >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) put(8, i, bit(i));
  put(8, 7, bit(6));
  put(8, 8, bit(7));
  put(7, 8, bit(8));
  for (let i = 9; i < 15; i++) put(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) put(n - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) put(8, n - 15 + i, bit(i));
  put(8, n - 8, 1);
  let pos = 0, up = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    for (let s = 0; s < n; s++) {
      const y = up ? n - 1 - s : s;
      for (let d = 0; d < 2; d++) {
        const x = right - d;
        if (grid[y][x] !== null) continue;
        const b = pos < all.length * 8 ? (all[pos >> 3] >> (7 - pos % 8)) & 1 : 0;
        put(x, y, b ^ ((x + y) % 2 === 0 ? 1 : 0));
        pos++;
      }
    }
    up = !up;
  }
  return grid;
}
if (typeof module !== 'undefined' && module.exports) module.exports = {qrGrid};
else window.qrGrid = qrGrid;
