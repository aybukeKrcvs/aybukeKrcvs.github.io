import tr from '~/i18n/tr.json';
import en from '~/i18n/en.json';

export const langs = ['tr', 'en'] as const;
export type Lang = (typeof langs)[number];
export type Text = string | { tr?: string | undefined; en?: string | undefined };
export type UiKey = keyof typeof tr;

export const defaultLang: Lang = 'tr';
export const other = (lang: Lang): Lang => (lang === 'tr' ? 'en' : 'tr');

const ui: Record<Lang, Partial<Record<UiKey, string>>> = { tr, en };

/** Straight quotes in the content files become typographic ones on the page. */
const curly = (s: string) => s.replace(/(\p{L})'(?=\p{L})/gu, '$1’').replace(/"([^"]*)"/g, '“$1”');

/** Interface text. Missing keys fall back to Turkish. */
export function t(lang: Lang, key: UiKey, vars: Record<string, string | number> = {}): string {
  const raw = ui[lang][key] ?? tr[key];
  return curly(raw).replace(/\{(\w+)\}/g, (slot, name) => String(vars[name] ?? slot));
}

/** Content text. A missing language falls back to the other one. */
export function tx(lang: Lang, value: Text | undefined): string {
  if (value === undefined) return '';
  return curly(typeof value === 'string' ? value : (value[lang] ?? value[other(lang)] ?? ''));
}

/** lang attribute for a text that fell back, so screen readers pronounce it correctly. */
export function langOf(lang: Lang, value: Text | undefined): Lang | undefined {
  if (value === undefined || typeof value === 'string') return undefined;
  return value[lang] ? undefined : other(lang);
}

const paths = {
  home: { tr: '/', en: '/en/' },
  projects: { tr: '/projeler/', en: '/en/projects/' },
  experience: { tr: '/deneyim/', en: '/en/experience/' },
  education: { tr: '/egitim/', en: '/en/education/' },
  cv: { tr: '/cv/', en: '/en/cv/' },
  certifications: { tr: '/sertifikalar/', en: '/en/certifications/' },
  contact: { tr: '/iletisim/', en: '/en/contact/' },
  privacy: { tr: '/gizlilik/', en: '/en/privacy/' },
} as const;
export type Route = keyof typeof paths;

export const href = (lang: Lang, route: Route, slug?: string) =>
  paths[route][lang] + (slug ? `${slug}/` : '');

export const nav: Route[] = ['home', 'projects', 'experience', 'education', 'certifications', 'contact'];
