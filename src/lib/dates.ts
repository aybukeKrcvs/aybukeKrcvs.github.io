import { t, type Lang } from './i18n';

const locale = (lang: Lang) => (lang === 'tr' ? 'tr-TR' : 'en-GB');

/** "2026-07" -> "Temmuz 2026" / "July 2026". A bare year stays a year. */
export function formatDate(lang: Lang, value: string): string {
  const [y, m] = value.split('-').map(Number);
  if (!m) return String(y);
  return new Intl.DateTimeFormat(locale(lang), { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y!, m - 1, 1)));
}

export function formatRange(lang: Lang, start: string, end?: string, ongoing = true): string {
  const from = formatDate(lang, start);
  if (!end) return ongoing ? `${from} – ${t(lang, 'present')}` : from;
  if (end === start) return from;
  const [a, b] = [start.split('-'), end.split('-')];
  const to = formatDate(lang, end);
  return a[0] === b[0] && a[1] && b[1] ? `${from.replace(/\s*\d{4}$/, '')} – ${to}` : `${from} – ${to}`;
}

/** Position on a numeric month axis, used by the timeline. */
export function toMonths(value: string, endOfMonth = false): number {
  const [y, m] = value.split('-').map(Number);
  return y! * 12 + ((m ?? (endOfMonth ? 12 : 1)) - 1) + (endOfMonth ? 1 : 0);
}
