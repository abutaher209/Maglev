// Expo config plugin: One Downloader raster icons, generated from geometry at prebuild time.
//
// The launcher's default icon is a VectorDrawable (assets/app-icons/, see withAppIcons.js), but Expo
// also reads PNGs from assets/ for the app icon, adaptive icon, splash and favicon. Those PNGs are
// binary, so instead of committing new binaries this plugin redraws them from the same "1" download
// 1D logo geometry as assets/brand/one-downloader-mark.svg whenever the Expo config is resolved
// (which happens before prebuild reads the icon paths). Pure Node (zlib only), no dependencies.
// Settings offers the same 1D logo in many colours; the original author's credit is untouched.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const TILE = [0xe3, 0x06, 0x13, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

// Polygons in the 108x108 design box (same coordinates as the SVG/vector drawables), pre-scaled
// by the 0.92 fit the alternate icons use. HOLE is painted clear so the D counter stays open on
// transparent outputs; on the red tile it simply shows the tile.
const S = (pts) => pts.map(([x, y]) => [x * 0.92 + 4.32, y * 0.92 + 4.32]);
const MARK_POLYS = [
  S([[26, 45], [44, 32], [44, 77], [35, 70], [35, 47], [26, 51]]),
  S([[47, 32], [63, 32], [74, 37], [81, 46], [83, 55], [80, 65], [73, 72], [63, 76], [45, 76], [54, 67], [47, 60]]),
  S([[61, 47], [71, 54], [61, 61]]),
  S([[22, 78], [38, 70], [56, 62], [74, 52], [87, 41], [86, 46], [70, 58], [52, 67], [34, 75], [22, 80]]),
];
const HOLE_POLYS = [S([[56, 41], [63, 41], [70, 45], [74, 51], [74, 59], [70, 64], [63, 67], [56, 67]])];

function inside(px, py, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// Render size x size RGBA pixels. `scale` zooms the 108 box around its centre; mono paints every
// shape white. 2x supersampling for anti-aliased edges.
function render(size, { bg, scale = 1, mono = false }) {
  const SS = 2;
  const px = Buffer.alloc(size * size * 4);
  const layers = mono
    ? [[WHITE, MARK_POLYS], [CLEAR, HOLE_POLYS], [WHITE, [MARK_POLYS[2], MARK_POLYS[3]]]]
    : [[WHITE, MARK_POLYS], [bg, HOLE_POLYS], [WHITE, [MARK_POLYS[2], MARK_POLYS[3]]]];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const dx = 54 + (((x + (sx + 0.5) / SS) / size) * 108 - 54) / scale;
          const dy = 54 + (((y + (sy + 0.5) / SS) / size) * 108 - 54) / scale;
          let c = bg;
          for (const [colour, polys] of layers) {
            if (polys.some((p) => inside(dx, dy, p))) c = colour;
          }
          r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3];
        }
      }
      const n = SS * SS;
      const o = (y * size + x) * 4;
      px[o + 3] = Math.round(a / n);
      if (a > 0) {
        px[o] = Math.round(r / a); px[o + 1] = Math.round(g / a); px[o + 2] = Math.round(b / a);
      }
    }
  }
  return px;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const OUTPUTS = [
  ['icon.png', 1024, { bg: TILE }],
  ['adaptive-icon.png', 1024, { bg: CLEAR }],
  ['adaptive-icon-monochrome.png', 1024, { bg: CLEAR, mono: true }],
  ['splash-icon.png', 1024, { bg: CLEAR, scale: 1.6 }],
  ['favicon.png', 48, { bg: TILE }],
];

function writeIcons(projectRoot) {
  const assets = path.join(projectRoot, 'assets');
  for (const [name, size, opts] of OUTPUTS) {
    fs.writeFileSync(path.join(assets, name), png(size, render(size, opts)));
  }
}

function withOneDownloaderIcon(config) {
  // Config resolution runs before prebuild's icon mods read assets/, so writing here is enough.
  writeIcons(config._internal?.projectRoot || process.cwd());
  return config;
}

module.exports = withOneDownloaderIcon;
module.exports.writeIcons = writeIcons;
