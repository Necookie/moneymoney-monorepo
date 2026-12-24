/**
 * One-off generator for the app icon, adaptive icon layers, splash and notification icon:
 * the dot-matrix "m." mark drawn from geometric primitives, 4×4 supersampled, encoded as PNG with node:zlib only (no dependencies).
 *
 *   node apps/mobile/scripts/generate-brand-assets.mjs
 *
 * The generated PNGs are committed; re-run only when the brand mark changes.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const INK = [0x00, 0x00, 0x00];
const ACCENT = [0xe4, 0xf2, 0x22];
const WHITE = [0xff, 0xff, 0xff];

// ── PNG encoding ────────────────────────────────────────────────────────────────────────────
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ── Mark geometry ───────────────────────────────────────────────────────────────────────────
// Same dots as src/lib/dotLogo.ts, in grid cells: the letter "m" on 5×5 and a full stop.
const M_ROWS = ['11110', '10101', '10101', '10101', '10101'];
const DOT_RADIUS = 0.42;
const PERIOD = [6.5, 4.5];
const DOTS = M_ROWS.flatMap((row, y) =>
  [...row].flatMap((dot, x) => (dot === '1' ? [[x + 0.5, y + 0.5]] : [])),
);
const near = (px, py, [cx, cy]) => Math.hypot(px - cx, py - cy) <= DOT_RADIUS;

/** Dot-matrix "m.": 1 = letter, 2 = full stop. */
const dotMark = {
  width: 7,
  height: 5,
  at: (px, py) => (near(px, py, PERIOD) ? 2 : DOTS.some((d) => near(px, py, d)) ? 1 : 0),
};

// Solid "m" for the status bar, where dots would blur together. x-height = 1.
const S = 0.26; // stroke
const R = 0.5; // arch outer radius
const solidMark = {
  width: 4 * R - S,
  height: 1,
  at: (px, py) => {
    if (py < 0 || py > 1) return 0;
    const stems = [0, 2 * R - S, 4 * R - 2 * S];
    if (stems.some((x) => px >= x && px <= x + S && py >= R)) return 1;
    if (px >= 0 && px <= S) return 1; // left stem runs full height
    const arch = (cx) => {
      const d = Math.hypot(px - cx, py - R);
      return py <= R && d <= R && d >= R - S;
    };
    return arch(R) || arch(3 * R - S) ? 1 : 0;
  },
};

/**
 * Render a mark centred, `scale` = mark width as a fraction of the canvas width.
 * `colors` = [letter, full stop]; `bg` null = transparent.
 */
function render(size, { mark = dotMark, bg, colors, scale }) {
  const rgba = Buffer.alloc(size * size * 4);
  const unit = (size * scale) / mark.width;
  const ox = (size - mark.width * unit) / 2;
  const oy = (size - mark.height * unit) / 2;
  const SS = 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hits = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const gx = (x + (sx + 0.5) / SS - ox) / unit;
          const gy = (y + (sy + 0.5) / SS - oy) / unit;
          hits[mark.at(gx, gy)]++;
        }
      }
      const a = (hits[1] + hits[2]) / (SS * SS);
      const fg = hits[2] > hits[1] ? colors[1] : colors[0];
      const i = (y * size + x) * 4;
      for (let c = 0; c < 3; c++)
        rgba[i + c] = bg ? Math.round(bg[c] * (1 - a) + fg[c] * a) : fg[c];
      rgba[i + 3] = bg ? 255 : Math.round(a * 255);
    }
  }
  return encodePng(size, size, rgba);
}

function solid(size, color) {
  const rgba = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    rgba[i * 4] = color[0];
    rgba[i * 4 + 1] = color[1];
    rgba[i * 4 + 2] = color[2];
    rgba[i * 4 + 3] = 255;
  }
  return encodePng(size, size, rgba);
}

const BRAND = [WHITE, ACCENT];
const files = {
  'icon.png': render(1024, { bg: INK, colors: BRAND, scale: 0.62 }),
  // Adaptive icon: the launcher masks to ~66% of the canvas, so keep the mark inside it.
  'android-icon-foreground.png': render(1024, { bg: null, colors: BRAND, scale: 0.42 }),
  'android-icon-background.png': solid(1024, INK),
  'android-icon-monochrome.png': render(1024, { bg: null, colors: [WHITE, WHITE], scale: 0.42 }),
  'splash-icon.png': render(1024, { bg: null, colors: BRAND, scale: 0.6 }),
  // Android status-bar icon: white on transparent.
  'notification-icon.png': render(96, {
    mark: solidMark,
    bg: null,
    colors: [WHITE, WHITE],
    scale: 0.82,
  }),
};
for (const [name, png] of Object.entries(files)) {
  writeFileSync(join(OUT, name), png);
  console.log(`wrote assets/${name} (${png.length} bytes)`);
}
