// Draws the home page heatmap from src/data/load-2024.json: one pixel per hour.
// The scales must match --heat-0 to --heat-4 in src/styles/tokens.css.
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

const scales = {
  light: ['#f9eeee', '#e9b0b4', '#c43a55', '#74122f', '#2a0716'],
  dark: ['#2b1a21', '#6a1f3a', '#c23b4e', '#f58f63', '#ffe3b3'],
};
const { hours } = JSON.parse(await readFile('src/data/load-2024.json', 'utf8'));
const days = hours.length / 24;
// Extreme hours are clipped at the 1st and 99th percentile so ordinary days keep their contrast.
const sorted = hours.toSorted((a, b) => a - b);
const [lo, hi] = [sorted[Math.floor(sorted.length * 0.01)], sorted[Math.floor(sorted.length * 0.99)]];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

await mkdir('public/heatmap', { recursive: true });
for (const [theme, stops] of Object.entries(scales)) {
  const colours = stops.map(rgb);
  const px = Buffer.alloc(days * 24 * 3);
  hours.forEach((value, i) => {
    const x = Math.min(1, Math.max(0, (value - lo) / (hi - lo))) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(x));
    const at = ((i % 24) * days + Math.floor(i / 24)) * 3;
    colours[k].forEach((c, ch) => { px[at + ch] = Math.round(c + (colours[k + 1][ch] - c) * (x - k)); });
  });
  await sharp(px, { raw: { width: days, height: 24, channels: 3 } }).png({ compressionLevel: 9 }).toFile(`public/heatmap/${theme}.png`);
  // The same map, enlarged, is the cover of the project page.
  if (theme === 'light') await sharp(px, { raw: { width: days, height: 24, channels: 3 } }).resize(days * 4, 24 * 22, { kernel: 'nearest', fit: 'fill' }).png().toFile('src/assets/projects/electricity-map.png');
}
console.log(`Heatmap: ${days} days, scale ${lo} to ${hi} MWh.`);
