import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// The public address of the site. Used for canonical links, hreflang, sitemap and
// Open Graph. Set SITE_URL in the hosting panel; Vercel and Netlify values are fallbacks.
const env = process.env;
const site =
  env.SITE_URL ||
  (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  env.URL ||
  'https://aybukekrcvs.github.io';

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [mdx(), sitemap({ filter: (page) => !/\/404\/?$/.test(page) })],
  // Prism writes class names only. Shiki writes style="" attributes, which the
  // Content-Security-Policy of this site blocks on purpose.
  markdown: { syntaxHighlight: 'prism' },
  // Nothing inline: every script and stylesheet is a file, so CSP needs no 'unsafe-inline'.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
  devToolbar: { enabled: false },
});
