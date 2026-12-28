// Draws the social sharing pictures (1200x630) from the built site's titles.
// Run after `npm run build`; commit public/og. A page without its own picture uses the site one.
import { glob, mkdir, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const font = async (p) => `url(data:font/woff2;base64,${(await readFile(`node_modules/@fontsource-variable/stix-two-text/files/${p}`)).toString('base64')})`;
const [latin, ext] = await Promise.all([font('stix-two-text-latin-wght-normal.woff2'), font('stix-two-text-latin-ext-wght-normal.woff2')]);
const map = (await readFile('public/heatmap/light.png')).toString('base64');
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const un = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
const meta = (html, p) => un(html.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`))?.[1] ?? '');

const pages = [['tr', 'site', 'dist/index.html'], ['en', 'site', 'dist/en/index.html']];
for await (const f of glob('dist/projeler/*/index.html')) pages.push(['tr', f.split(/[\\/]/)[2], f]);
for await (const f of glob('dist/en/projects/*/index.html')) pages.push(['en', f.split(/[\\/]/)[3], f]);

await mkdir('public/og', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [lang, slug, file] of pages) {
  const html = await readFile(file, 'utf8');
  const site = meta(html, 'site_name');
  const title = slug === 'site' ? site : meta(html, 'title');
  const sub = slug === 'site' ? meta(html, 'title').replace(`${site}, `, '') : site;
  await page.setContent(`<style>
    @font-face{font-family:S;src:${latin};font-weight:400 700}
    @font-face{font-family:S;src:${ext};font-weight:400 700;unicode-range:U+0100-02FF,U+1E00-1EFF,U+20A0-20CF}
    body{margin:0;height:630px;display:grid;grid-template-rows:1fr 210px;font-family:S,serif;color:#23141a;background:#fff}
    div{padding:64px 72px;display:grid;align-content:space-between}h1{font-size:${title.length > 34 ? 72 : 92}px;font-weight:500;line-height:1.05;letter-spacing:-.03em;margin:0;text-wrap:balance}
    p{margin:0;font-size:34px;color:#66525a}img{width:100%;height:210px;image-rendering:pixelated;display:block}</style>
    <div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><img src="data:image/png;base64,${map}">`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/og/${lang}-${slug}.png` });
}
await browser.close();
console.log(`${pages.length} sharing pictures written to public/og`);
