// Checks the built site: internal links, anchors, inline code, third-party requests, headers, translations.
import { glob, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { headerRules } from './headers.mjs';

const errors = [];
const pages = new Map();
for await (const f of glob('dist/**/*.html')) pages.set('/' + f.replaceAll('\\', '/').slice(5).replace(/index\.html$/, ''), await readFile(f, 'utf8'));
if (!pages.size) { console.error('dist/ is empty. Run npm run build first.'); process.exit(1); }

for (const [url, html] of pages) {
  const fail = (m) => errors.push(`${url}: ${m}`);
  for (const [, attr, raw] of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
    const link = raw.replaceAll('&amp;', '&');
    if (/^(https?:|mailto:|data:)/.test(link)) {
      if (link.startsWith('http:') && !link.startsWith('http://localhost')) fail(`insecure link ${link}`);
      continue;
    }
    const [path, hash] = link.split('#');
    const target = path || url;
    if (target.endsWith('/') ? !pages.has(target) : !existsSync(`dist${target}`)) fail(`broken ${attr} ${link}`);
    else if (hash && !pages.get(target)?.includes(`id="${hash}"`)) fail(`missing anchor ${link}`);
  }
  for (const [tag] of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) if (!/rel="[^"]*noopener[^"]*noreferrer/.test(tag)) fail(`unsafe new tab link ${tag}`);
  for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([^]*?)<\/script>/g)) if (body.trim() && !attrs.includes('application/ld+json')) fail('inline script (blocked by CSP)');
  if (/<style[\s>]/.test(html)) fail('inline <style> (blocked by CSP)');
  if (/<[^>]+\sstyle="/.test(html)) fail(`style attribute (blocked by CSP): ${html.match(/<[^>]+\sstyle="[^"]*"/)[0].slice(0, 120)}`);
  if (/<[^>]+\son\w+="/.test(html)) fail('inline event handler');
  for (const [, src] of html.matchAll(/<(?:script|img|link rel="stylesheet"|source)[^>]*\s(?:src|href)="(https?:[^"]+)"/g)) fail(`third-party resource ${src}`);
  if (/<img(?![^>]*\salt[\s=>])/.test(html)) fail('image without alt');
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) fail('page needs exactly one h1');
  if (!/<title>[^<]{5,}<\/title>/.test(html) || !/name="description" content="[^"]{20,}"/.test(html)) fail('missing title or description');
}

const vercel = JSON.parse(await readFile('vercel.json', 'utf8')).headers;
const a = (await headerRules()).map((r) => [r.pattern.replace('*', '(.*)'), r.headers]);
const b = vercel.map((r) => [r.source, r.headers.map((h) => [h.key, h.value])]);
if (JSON.stringify(a) !== JSON.stringify(b)) errors.push('public/_headers and vercel.json are different');

const [tr, en] = await Promise.all(['tr', 'en'].map(async (l) => JSON.parse(await readFile(`src/i18n/${l}.json`, 'utf8'))));
for (const k of new Set([...Object.keys(tr), ...Object.keys(en)])) if (!(k in tr) || !(k in en)) errors.push(`interface text "${k}" exists in one language only`);

errors.forEach((e) => console.log('  ' + e));
console.log(`Site kontrolü: ${pages.size} sayfa, ${errors.length} hata.`);
process.exit(errors.length ? 1 : 0);
