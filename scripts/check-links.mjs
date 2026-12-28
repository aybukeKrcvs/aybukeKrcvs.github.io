// Asks every external link whether it still works. Needs the internet, so it runs weekly and not on every build.
import { glob, readFile } from 'node:fs/promises';
const links = new Map();
for await (const f of glob('dist/**/*.html')) for (const [, l] of (await readFile(f, 'utf8')).matchAll(/<a [^>]*href="(https:[^"]+)"/g)) links.set(l.replaceAll('&amp;', '&'), f);
let broken = 0;
for (const [url, from] of links) {
  let status;
  try { status = (await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (link check)' } })).status; }
  catch (e) { status = e.cause?.code ?? e.name; }
  // LinkedIn answers 999 to every script, and 401, 403 and 429 mean "exists, but not for bots".
  const unsure = [401, 403, 429, 999].includes(status);
  const ok = typeof status === 'number' && status < 400;
  if (!ok && !unsure) broken += 1;
  console.log(`${ok ? 'ok     ' : unsure ? 'unsure ' : 'BROKEN '} ${status} ${url}${ok ? '' : `  (${from})`}`);
}
console.log(`${links.size} external links, ${broken} broken.`);
process.exit(broken ? 1 : 0);
