/**
 * Генератор иконок PWA: рисует сине-голубую иконку с буквой «А» и сохраняет PNG.
 * Запуск: node scripts/generate-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import pngjs from 'pngjs';

const { PNG } = pngjs;

const SIZES = [
  { file: 'public/icons/icon-512.png', size: 512 },
  { file: 'public/icons/icon-192.png', size: 192 },
  { file: 'public/icons/maskable-512.png', size: 512 },
  { file: 'public/icons/apple-touch-icon.png', size: 180 },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (a, b, t) => a + (b - a) * t;

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

const TOP = hexToRgb('#2563EB');
const BOTTOM = hexToRgb('#38BDF8');

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lengthSq, 0, 1);
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return Math.hypot(px - cx, py - cy);
}

function roundedRectCoverage(x, y, size, radius) {
  const inset = 0;
  const min = inset;
  const max = size - inset;
  const cx = clamp(x, min + radius, max - radius);
  const cy = clamp(y, min + radius, max - radius);
  const distance = Math.hypot(x - cx, y - cy);
  // мягкая граница ~1px
  return clamp(radius - distance + 0.5, 0, 1);
}

function render(size, maskable) {
  const png = new PNG({ width: size, height: size });
  const scale = size / 512;
  const radius = 512 * 0.225 * scale;
  const stroke = 46 * scale;
  const samples = 4;

  // Геометрия буквы «А» в координатах 512×512
  const apex = [256, 126];
  const leftFoot = [143, 394];
  const rightFoot = [369, 394];
  const barLeft = [197, 312];
  const barRight = [315, 312];

  const letterSegments = [
    [apex[0], apex[1], leftFoot[0], leftFoot[1]],
    [apex[0], apex[1], rightFoot[0], rightFoot[1]],
    [barLeft[0], barLeft[1], barRight[0], barRight[1]],
  ];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let bgR = 0;
      let bgG = 0;
      let bgB = 0;
      let bgA = 0;
      let letter = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;

          const coverage = roundedRectCoverage(px, py, size, radius);
          bgA += coverage;

          const t = clamp(py / size, 0, 1);
          let r = mix(TOP[0], BOTTOM[0], t);
          let g = mix(TOP[1], BOTTOM[1], t);
          let b = mix(TOP[2], BOTTOM[2], t);

          // световой блик сверху слева
          const glow = Math.max(0, 1 - Math.hypot(px - size * 0.28, py - size * 0.16) / (size * 0.7));
          r = mix(r, 255, glow * 0.34);
          g = mix(g, 255, glow * 0.34);
          b = mix(b, 255, glow * 0.34);

          bgR += r * coverage;
          bgG += g * coverage;
          bgB += b * coverage;

          const lx = px / scale;
          const ly = py / scale;
          let distance = Infinity;
          for (const [ax, ay, bx, by] of letterSegments) {
            distance = Math.min(distance, segmentDistance(lx, ly, ax, ay, bx, by));
          }
          const letterCoverage = clamp(stroke / 2 - distance + 0.6, 0, 1) * (maskable ? 0.94 : 1);
          letter += letterCoverage;
        }
      }

      const total = samples * samples;
      const alpha = bgA / total;
      const idx = (size * y + x) * 4;

      const rBg = bgR / Math.max(bgA, 1e-6);
      const gBg = bgG / Math.max(bgA, 1e-6);
      const bBg = bgB / Math.max(bgA, 1e-6);

      const letterAmount = clamp(letter / total, 0, 1);

      png.data[idx] = Math.round(mix(rBg, 255, letterAmount));
      png.data[idx + 1] = Math.round(mix(gBg, 255, letterAmount));
      png.data[idx + 2] = Math.round(mix(bBg, 255, letterAmount));
      png.data[idx + 3] = Math.round(alpha * 255);
    }
  }

  return png;
}

for (const { file, size } of SIZES) {
  const png = render(size, file.includes('maskable'));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, PNG.sync.write(png));
  console.log('written', file);
}
