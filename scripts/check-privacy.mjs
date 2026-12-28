// Looks for personal data, metadata, secrets and unfinished placeholders before publishing.
import { glob, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { pdfText } from './pdf.mjs';

const problems = [];
const say = (level, file, text) => problems.push({ level, file, text });

const textRules = [
  ['HIGH', /-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  ['HIGH', /\b(ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/, 'GitHub token'],
  ['HIGH', /\bAKIA[0-9A-Z]{16}\b/, 'AWS key'],
  ['HIGH', /\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API key'],
  ['HIGH', /\bsk-[A-Za-z0-9_-]{20,}/, 'API key'],
  ['HIGH', /(?<![\d.])(\+90[ -]?|0)5\d{2}[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}(?!\d)/, 'mobile phone number'],
];
/** Turkish national ID numbers carry two check digits, so random 11-digit numbers do not match. */
const isNationalId = (s) => {
  const d = [...s].map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  return d[0] !== 0 && (((odd * 7 - even) % 10) + 10) % 10 === d[9] && d.slice(0, 10).reduce((a, b) => a + b) % 10 === d[10];
};
function scan(file, text) {
  for (const [level, re, name] of textRules) if (re.test(text)) say(level, file, name);
  for (const m of text.matchAll(/(?<![\d.])\d{11}(?![\d.])/g)) if (isNationalId(m[0])) say('HIGH', file, 'possible national ID number');
}

for (const pattern of ['src/**/*.{astro,ts,md,mdx,json,yaml}', 'public/**/*.{js,svg,txt}', 'dist/**/*.{html,js,json,css,xml,txt}', '*.{json,mjs,md,toml}', 'scripts/*.mjs'])
  for await (const f of glob(pattern)) if (!f.includes('package-lock')) scan(f, await readFile(f, 'utf8'));

// Images: the build strips metadata from src/assets, but the repository is public too.
for await (const f of glob('{src/assets,public,dist}/**/*.{png,jpg,jpeg,webp}')) {
  const m = await sharp(f).metadata();
  if (m.exif || m.xmp || m.iptc) say(f.startsWith('src') ? 'MEDIUM' : 'HIGH', f, 'image carries EXIF, XMP or IPTC metadata');
}

// PDFs: names and tools can hide in the document information, phone numbers in the text.
for await (const f of glob('public/**/*.pdf')) {
  const raw = (await readFile(f)).toString('latin1');
  if (/\/(Author|Creator)\s*\((?!\))/.test(raw)) say('LOW', f, 'PDF has author or creator metadata');
  const text = await pdfText(f);
  if (text.trim().length < 50) say('MEDIUM', f, 'PDF has no readable text (a scan?), so it could not be checked');
  scan(f, text);
}

for await (const f of glob('**/.env*', { exclude: (n) => n === 'node_modules' })) if (!f.endsWith('.env.example')) say('HIGH', f, 'environment file in the project folder (make sure Git ignores it)');

if (existsSync('dist')) {
  for await (const f of glob('dist/**/*.html')) if (/DOLDUR|class="todo"/.test(await readFile(f, 'utf8'))) say('HIGH', f, 'placeholder text in the published page');
}
let open = 0;
for await (const f of glob('src/content/**/*.{mdx,md,yaml}')) {
  if (!(await stat(f)).isFile()) continue;
  const n = (await readFile(f, 'utf8')).match(/<Todo>/g)?.length ?? 0;
  if (n) { open += n; console.log(`  yazılmayı bekliyor: ${f} (${n})`); }
}

for (const p of problems) console.log(`${p.level.padEnd(6)} ${p.file}: ${p.text}`);
const bad = problems.filter((p) => p.level !== 'LOW').length;
console.log(`Gizlilik kontrolü: ${problems.length} bulgu, ${open} açık not (yayınlanmıyor).`);
process.exit(bad ? 1 : 0);
