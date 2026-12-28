import { existsSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** The site also has to work before a CV is added to public/cv. */
const cvs = ['tr', 'en'].filter((l) => existsSync(`dist/cv/${l}/index.html`));

const pages = [
  ...cvs.flatMap((l) => [`/cv/${l}/`, `/en/cv/${l}/`]),
  '/', '/projeler/', '/projeler/turkiye-electricity-demand/', '/projeler/mediakit/', '/projeler/color-quantization/', '/projeler/iv-versaty/', '/projeler/turkish-coffee/', '/projeler/kimya-lab/', '/projeler/netelsan-intent-classifier/', '/deneyim/', '/egitim/', '/sertifikalar/', '/iletisim/', '/gizlilik/',
  '/en/', '/en/projects/', '/en/projects/air-quality-pipeline/', '/en/projects/iv-versaty/', '/en/projects/roll-a-ball/', '/projeler/dede-korkut/', '/projeler/lokal/', '/en/projects/netelsan-intent-classifier/', '/en/experience/', '/en/education/', '/en/certifications/', '/en/contact/', '/en/privacy/',
];

/** Collects anything the browser complains about, CSP violations included. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4399')) problems.push(`third-party request: ${r.url()}`); });
  return problems;
}

for (const theme of ['light', 'dark'] as const) {
  for (const width of [1440, 768, 360]) {
    test(`${theme} ${width}px: no errors, no overflow, accessible`, async ({ browser }) => {
      test.setTimeout(120_000);
      const context = await browser.newContext({ colorScheme: theme, viewport: { width, height: 900 } });
      const page = await context.newPage();
      const problems = watch(page);
      for (const path of pages) {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} scrolls sideways`).toBeLessThanOrEqual(0);
        // Open every toggle so its content is checked too.
        await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('main details').forEach((d) => { d.open = true; }));
        if (width !== 768) {
          const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
          expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
        }
      }
      expect(problems).toEqual([]);
      await context.close();
    });
  }
}

test('language switch keeps the page and is remembered', async ({ page }) => {
  await page.goto('/projeler/mediakit/');
  await page.locator('[data-lang-link]').click();
  await expect(page).toHaveURL('/en/projects/mediakit/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto('about:blank');
  await page.goto('/');
  await expect(page).toHaveURL('/en/');
  await page.locator('[data-lang-link]').click();
  await expect(page).toHaveURL('/');
  await page.goto('about:blank');
  await page.goto('/');
  await expect(page).toHaveURL('/');
});

test('theme choice survives a reload and is applied before the first paint', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.getByLabel('Tema').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.addInitScript(() => {
    // Records the theme at the moment <body> appears.
    new MutationObserver((_, o) => { if (document.body) { (window as any).early = document.documentElement.dataset.theme; o.disconnect(); } }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/projeler/');
  expect(await page.evaluate(() => (window as any).early)).toBe('dark');
  await page.getByLabel('Tema').selectOption('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('project filters combine, search ignores Turkish letters, address is shareable', async ({ page }) => {
  await page.goto('/projeler/');
  const shown = page.locator('#project-list > li:visible');
  const total = await shown.count();
  await page.locator('.tag', { hasText: /^Python$/ }).click();
  const python = await shown.count();
  expect(python).toBeLessThan(total);
  await page.locator('.tag', { hasText: /^Akademik$/ }).click();
  expect(await shown.count()).toBeLessThan(python);
  const url = page.url();
  expect(url).toContain('?');
  await page.goto(url);
  expect(await shown.count()).toBeLessThan(python);
  await page.getByRole('button', { name: 'Filtreleri temizle' }).click();
  await expect(shown).toHaveCount(total);
  // Unity is only in the tech lists, the filter has to pick it up from there.
  await page.locator('.tag', { hasText: /^Unity$/ }).click();
  await expect(shown.filter({ hasText: 'IV-VERSATY' })).toHaveCount(1);
  await page.locator('.tag', { hasText: /^Unity$/ }).click();
  await page.getByRole('searchbox').fill('turkiye');
  await expect(shown.first()).toContainText('Türkiye');
  await page.getByRole('searchbox').fill('<img src=x onerror=alert(1)>');
  await expect(shown).toHaveCount(0);
  await expect(page.locator('.empty')).toBeVisible();
});

test('pinned projects lead until a filter or an order is chosen', async ({ page }) => {
  await page.goto('/projeler/');
  const rows = page.locator('#project-list > li:visible');
  const ids = () => rows.evaluateAll((l) => l.map((el) => (el as HTMLElement).dataset.id));
  const ranks = () => rows.evaluateAll((l) => l.map((el) => Number((el as HTMLElement).dataset.rank)));
  const pins = page.locator('[data-pin-label]:visible');
  const start = await ids();
  const pinned = await pins.count();
  expect(pinned).toBeGreaterThan(0);
  for (let i = 0; i < pinned; i++) await expect(rows.nth(i).locator('[data-pin-label]')).toBeVisible();

  const order = page.getByLabel('Sıralama');
  await order.selectOption('newest');
  await expect(pins).toHaveCount(0);
  expect(await ranks()).toEqual([...(await ranks())].sort((a, b) => a - b));
  await order.selectOption('oldest');
  await expect(rows.first()).toContainText('Dede Korkut');
  await page.goto(page.url());
  await expect(rows.first()).toContainText('Dede Korkut');
  await order.selectOption('');
  expect(await ids()).toEqual(start);

  const tag = page.locator('.tag', { hasText: /^Python$/ });
  await tag.click();
  await expect(pins).toHaveCount(0);
  expect(await ranks()).toEqual([...(await ranks())].sort((a, b) => a - b));
  await tag.click();
  await expect(pins).toHaveCount(pinned);
  expect(await ids()).toEqual(start);
});

test('a project with several videos shows them side by side', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/projeler/iv-versaty/');
  const tops = await page.locator('[data-youtube]').evaluateAll((l) => l.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(tops.length).toBe(3);
  expect(new Set(tops).size).toBe(1);
});

test('certification filters work', async ({ page }) => {
  await page.goto('/en/certifications/');
  const shown = page.locator('#cert-list > li:visible');
  await page.getByLabel('Issuer').selectOption('Cisco');
  for (const li of await shown.all()) await expect(li).toContainText('Cisco');
  await page.goto('/en/certifications/?issuer=Nobody');
  await expect(shown.first()).toBeVisible();
});

test('lists are complete without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/projeler/');
  await expect(page.locator('form.filters')).toBeHidden();
  expect(await page.locator('#project-list > li:visible').count()).toBeGreaterThan(3);
  await context.close();
});

test('heatmap can be read with the keyboard', async ({ page }) => {
  await page.goto('/en/');
  const map = page.locator('[data-heatmap]');
  await map.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-heatmap-out]')).toContainText(/Friday,? 12 July, 14:00: [\d,]+ MWh/);
});

for (const width of [390, 1440]) test(`menu at ${width}px opens, closes with Escape and returns focus`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/');
  const summary = page.locator('[data-menu] summary');
  await summary.click();
  await expect(page.locator('[data-menu] nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-menu] nav')).toBeHidden();
  await expect(summary).toBeFocused();
});

test('skip link is the first stop of the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('copy button tells the truth', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/iletisim/');
  await page.getByRole('button', { name: 'Adresi kopyala' }).click();
  await expect(page.locator('#contact-mail')).toHaveText('Adres kopyalandı');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('@');
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')); });
  await page.getByRole('button', { name: 'Adresi kopyala' }).click();
  await expect(page.locator('#contact-mail')).toContainText('izin vermedi');
});

test('the policy blocks injected scripts and the page cannot be framed', async ({ page, request }) => {
  const response = await request.get('/');
  const h = response.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['content-security-policy']).not.toMatch(/unsafe-(inline|eval)/);
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['strict-transport-security']).toContain('max-age=');
  expect(h['referrer-policy']).toBeTruthy();
  expect(h['permissions-policy']).toContain('camera=()');
  await page.goto('/');
  expect(await page.evaluate(() => {
    const s = document.createElement('script');
    s.textContent = 'window.pwned = true';
    document.body.append(s);
    return (window as any).pwned ?? false;
  })).toBe(false);
});

test('unknown address shows the 404 page', async ({ page }) => {
  const response = await page.goto('/boyle-bir-sayfa-yok/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Bu sayfa yok');
});

test('reduced motion is respected', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('header stays in view and the top button brings the visitor back', async ({ page }) => {
  await page.goto('/projeler/');
  const up = page.getByRole('button', { name: 'Sayfanın başına dön' });
  await expect(up).toBeHidden();
  await page.evaluate(() => scrollTo(0, 1500));
  await expect(up).toBeVisible();
  expect((await page.locator('.site-head').boundingBox())!.y).toBe(0);
  await up.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('back button returns to the list with its filters', async ({ page }) => {
  await page.goto('/projeler/');
  await expect(page.locator('[data-back]')).toHaveCount(0);
  await page.locator('.tag', { hasText: /^Docker$/ }).click();
  const url = page.url();
  await page.locator('#project-list > li:visible h2 a').first().click();
  await page.locator('[data-back]').click();
  await expect(page).toHaveURL(url);
  await expect(page.locator('.time li:visible')).toHaveCount(await page.locator('#project-list > li:visible').count());
  await page.goto('/projeler/mediakit/');
  await page.locator('[data-back]').click();
  await expect(page).toHaveURL('/projeler/');
});

test('experience entries are toggles and a link can open one', async ({ page }) => {
  await page.goto('/deneyim/');
  const entry = page.locator('#netelsan');
  await expect(entry.locator('summary')).toContainText('AR-GE Stajyeri');
  await expect(entry.locator('.body')).toBeHidden();
  await entry.locator('summary').press('Enter');
  await expect(entry.locator('.body')).toBeVisible();
  await page.goto('/');
  await page.locator('.work a', { hasText: 'MAN' }).click();
  await expect(page.locator('#man-turkiye .body')).toBeVisible();
});

test('without a CV nothing points to one', async ({ page }) => {
  test.skip(cvs.length > 0, 'There is a CV.');
  for (const path of ['/', '/iletisim/']) {
    await page.goto(path);
    await expect(page.locator('a[href*="/cv/"], main .cv')).toHaveCount(0);
  }
});

test('CV opens on its own page and can be downloaded there', async ({ page }) => {
  test.skip(!cvs.length, 'No CV yet.');
  await page.goto('/');
  await page.locator('main .cv a').first().click();
  await expect(page).toHaveURL(`/cv/${cvs[0]}/`);
  await expect(page.locator('main img').first()).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: "PDF’i indir" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
});

test('lists run from new to old', async ({ page }) => {
  await page.goto('/projeler/');
  await page.getByLabel('Sıralama').selectOption('newest');
  const list = await page.locator('#project-list li[data-dated] h2').allTextContents();
  const line = await page.locator('.time .name').allTextContents();
  expect(line).toEqual(list);
  await page.goto('/deneyim/');
  expect(await page.locator('.entry h2').allTextContents()).toEqual(['Netelsan', 'MAN Türkiye A.Ş.', 'Genç Çizgi Bilişim']);
});
