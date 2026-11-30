// Generates the app icons (original artwork) as PNGs with no dependencies.
// Run: npm run icons
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      // 4x supersampling
      let acc = [0, 0, 0];
      for (let sy = 0; sy < 2; sy++)
        for (let sx = 0; sx < 2; sx++) {
          const p = pixel((x + (sx + 0.5) / 2) / size, (y + (sy + 0.5) / 2) / size);
          acc = acc.map((v, i) => v + p[i]);
        }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = acc[0] / 4;
      raw[o + 1] = acc[1] / 4;
      raw[o + 2] = acc[2] / 4;
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const BG = [11, 13, 18];
const TOP = [255, 214, 102];
const BOT = [255, 122, 69];

// Icon: a faceted upward chevron "gem" over a dark field.
function pixel(u, v) {
  const x = u - 0.5;
  const y = v - 0.5;
  let col = mix(BG, [24, 28, 38], Math.max(0, 0.5 - Math.hypot(x, y)) * 1.6);
  // gem: hexagon-ish diamond
  const gx = Math.abs(x) / 0.3;
  const gy = (y + 0.02) / 0.34;
  const inGem = gy > -1 && gy < 1 && gx < 1 - Math.max(0, -gy) * 0.55 - Math.max(0, gy) * 1.0;
  if (inGem) {
    const t = (gy + 1) / 2;
    col = mix(TOP, BOT, t);
    if (x < 0) col = col.map((c) => c * 0.82);
    // inner chevron cutout
    const cy = y + 0.04 - Math.abs(x) * 0.9;
    if (cy > -0.03 && cy < 0.04 && Math.abs(x) < 0.17) col = mix(col, BG, 0.85);
  }
  return col;
}

writeFileSync('public/icon-512.png', png(512, pixel));
writeFileSync('public/icon-192.png', png(192, pixel));
writeFileSync('public/apple-touch-icon.png', png(180, pixel));
console.log('icons written');
