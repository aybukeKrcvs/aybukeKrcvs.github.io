import type { ImageMetadata } from 'astro';
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/projects/*.{png,jpg,jpeg,webp}', { eager: true });
/** Looks an image up by file name in src/assets/projects and explains itself when it is missing. */
export function image(name: string): ImageMetadata {
  const hit = files[`/src/assets/projects/${name}`];
  if (!hit) throw new Error(`Image "${name}" was not found in src/assets/projects/.`);
  return hit.default;
}
