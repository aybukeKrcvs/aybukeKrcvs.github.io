// Renders every src/content/projects/*/<name>.<lang>.mmd to a light and a dark SVG.
// Mermaid runs here, once, on your computer. Visitors download only the finished picture.
import { glob, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const themes = {
  light: { bg: '#f8f0f1', ink: '#23141a', line: '#8d757d' },
  dark: { bg: '#2b1a21', ink: '#f6e9e4', line: '#96777f' },
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const page = await browser.newPage();
await page.setContent('<!doctype html><div id="x"></div>');
await page.addScriptTag({ path: 'node_modules/mermaid/dist/mermaid.min.js' });
let n = 0;
for await (const file of glob('src/content/projects/*/*.mmd')) {
  const source = await readFile(file, 'utf8');
  for (const [theme, c] of Object.entries(themes)) {
    const svg = await page.evaluate(async ([source, c, id]) => {
      window.mermaid.initialize({
        startOnLoad: false, theme: 'base', securityLevel: 'strict', htmlLabels: false,
        flowchart: { htmlLabels: false, curve: 'linear', nodeSpacing: 28, rankSpacing: 44, padding: 14 },
        themeVariables: {
          fontFamily: 'system-ui, sans-serif', fontSize: '16px', background: 'transparent',
          primaryColor: c.bg, primaryTextColor: c.ink, primaryBorderColor: c.line, lineColor: c.line,
          secondaryColor: c.bg, tertiaryColor: c.bg, textColor: c.ink,
        },
      });
      const { svg } = await window.mermaid.render(id, source);
      const el = document.createElement('div');
      el.innerHTML = svg;
      const root = el.querySelector('svg');
      const [, , w, h] = root.getAttribute('viewBox').split(/\s+/).map(Number);
      root.setAttribute('width', String(Math.ceil(w)));
      root.setAttribute('height', String(Math.ceil(h)));
      // Turn the generated stylesheet into plain attributes. A <style> inside the file would be
      // blocked by the site's CSP and every box would turn black.
      document.body.append(el);
      const props = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline'];
      for (const node of root.querySelectorAll('*')) {
        if (/^(style|defs|marker|clipPath|filter)$/.test(node.tagName)) continue;
        const css = getComputedStyle(node);
        for (const p of props) {
          const v = css.getPropertyValue(p);
          if (v && v !== 'none' && v !== 'auto' && v !== 'normal') node.setAttribute(p, v);
          else if (p === 'fill' && v === 'none') node.setAttribute(p, v);
        }
        if (css.display === 'none') node.setAttribute('display', 'none');
      }
      root.querySelectorAll('style').forEach((n) => n.remove());
      for (const node of [root, ...root.querySelectorAll('*')]) for (const a of ['style', 'class', 'data-look', 'data-et']) node.removeAttribute(a);
      const out = new XMLSerializer().serializeToString(root);
      el.remove();
      return out;
    }, [source, c, `d${n++}`]);
    await writeFile(file.replace(/\.mmd$/, `.${theme}.svg`), svg);
  }
  console.log('rendered', file);
}
await browser.close();
