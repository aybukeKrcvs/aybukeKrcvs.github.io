import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { langs, type Lang } from './i18n';
import { site } from './content';

/** The CV languages whose PDF is really in public/cv. A missing one is not linked anywhere. */
export async function cvLangs(): Promise<Lang[]> {
  const { cv } = await site();
  return langs.filter((l) => cv[l] && existsSync(`./public${cv[l]}`));
}
export const cvPaths = async () => (await cvLangs()).map((cv) => ({ params: { cv }, props: { cv } }));

/** The page pictures made by scripts/cv.mjs. */
export async function cvPages(pdf: string) {
  const pages: { src: string; width: number; height: number }[] = [];
  for (let i = 1; ; i++) {
    const src = pdf.replace(/\.pdf$/, `-${i}.webp`);
    if (!existsSync(`./public${src}`)) return pages;
    const { width = 0, height = 0 } = await sharp(`./public${src}`).metadata();
    pages.push({ src, width, height });
  }
}
