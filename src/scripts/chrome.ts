// Header behaviour: theme choice, language memory, menu.
const root = document.documentElement;
const save = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* storage blocked: the choice lasts for this page */ }
};

for (const select of document.querySelectorAll<HTMLSelectElement>('[data-theme-select]')) {
  select.value = root.dataset.choice ?? 'system';
  select.addEventListener('change', () => {
    root.dataset.choice = select.value;
    save('theme', select.value);
    dispatchEvent(new Event('themechoice'));
  });
}

for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]')) {
  link.addEventListener('click', () => save('lang', link.hreflang));
}

const menu = document.querySelector<HTMLDetailsElement>('[data-menu]');
if (menu) {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (menu.open && !menu.contains(e.target as Node)) menu.open = false;
  });
}

// Back button: return to the list exactly as it was left (filters, scroll) when the visitor came from it.
document.querySelector<HTMLAnchorElement>('[data-back]')?.addEventListener('click', (e) => {
  const link = e.currentTarget as HTMLAnchorElement;
  if (e.ctrlKey || e.metaKey || e.shiftKey || !document.referrer) return;
  const from = new URL(document.referrer);
  if (from.origin !== location.origin || from.pathname !== new URL(link.href).pathname) return;
  e.preventDefault();
  history.back();
});

// Back to top, visible after the first screen.
const topButton = document.querySelector<HTMLButtonElement>('[data-top]');
if (topButton) {
  const update = () => { topButton.hidden = scrollY < innerHeight * 0.6; };
  addEventListener('scroll', update, { passive: true });
  update();
  topButton.addEventListener('click', () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  });
}

// A link such as /deneyim/#netelsan opens that entry.
const openTarget = () => {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target instanceof HTMLDetailsElement) { target.open = true; target.scrollIntoView(); }
};
addEventListener('hashchange', openTarget);
if (location.hash) openTarget();
