// Expo config plugin: One Downloader raster icons, generated from geometry at prebuild time.
//
// The launcher's default icon is a VectorDrawable (assets/app-icons/, see withAppIcons.js), but Expo
// also reads PNGs from assets/ for the app icon, adaptive icon, splash and favicon. Those PNGs are
// binary, so instead of committing new binaries this plugin redraws them from the same "1" download
// arrow geometry as assets/brand/one-downloader-mark.svg whenever the Expo config is resolved
// (which happens before prebuild reads the icon paths). Pure Node (zlib only), no dependencies.
// Alternate train icons stay available in Settings; the original author's credit is untouched.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const TILE = [0x0b, 0x2a, 0x30, 255];
const LIME = [0xa5, 0xfb, 0x48, 255];
const CYAN = [0x01, 0xe5, 0xef, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

// Polygons in the 108x108 design box (same coordinates as the SVG/vector drawables).
const LIME_POLYS = [[[64, 28], [52, 28], [42, 40], [42, 46], [52, 46], [52, 56], [64, 56]]];
const CYAN_POLYS = [
  [[45, 56], [71, 56], [58, 68]], // arrowhead
  [[38, 71], [42, 71], [42, 74], [74, 74], [74, 71], [78, 71], [78, 78], [38, 78]], // tray
  [[28, 44], [42, 44], [42, 47], [28, 47]], // speed lines
  [[32, 50], [42, 50], [42, 53], [32, 53]],
];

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
    ? [[WHITE, [...LIME_POLYS, ...CYAN_POLYS]]]
    : [[LIME, LIME_POLYS], [CYAN, CYAN_POLYS]];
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
