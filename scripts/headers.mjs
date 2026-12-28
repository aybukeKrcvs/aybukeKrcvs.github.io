// Reads public/_headers (Netlify and Cloudflare Pages format).
import { readFile } from 'node:fs/promises';

export async function headerRules() {
  const rules = [];
  for (const line of (await readFile('public/_headers', 'utf8')).split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (/^\S/.test(line)) {
      const pattern = line.trim();
      const re = new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
      rules.push({ pattern, test: (p) => re.test(p), headers: [] });
    } else {
      const i = line.indexOf(':');
      rules.at(-1).headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}
