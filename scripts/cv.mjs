// Turns the CV files into pictures for the CV page: public/cv/<name>.pdf -> <name>-1.webp, <name>-2.webp ...
// Runs by itself before `npm run dev` and `npm run build`, so replacing the PDF is enough.
import { glob, rm, stat } from 'node:fs/promises';
import sharp from 'sharp';
import { openPdf } from './pdf.mjs';

for await (const old of glob('public/cv/*-[0-9]*.webp')) if (!(await stat(old.replace(/-\d+\.webp$/, '.pdf')).catch(() => 0))) await rm(old);
for await (const file of glob('public/cv/*.pdf')) {
  const made = await stat(file.replace(/\.pdf$/, '-1.webp')).catch(() => 0);
  if (made && made.mtimeMs > (await stat(file)).mtimeMs) continue;
  for await (const old of glob(file.replace(/\.pdf$/, '-[0-9]*.webp'))) await rm(old);
  const doc = await openPdf(file);
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1600 / page.getViewport({ scale: 1 }).width });
    const { canvas, context } = doc.canvasFactory.create(viewport.width, viewport.height);
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    await sharp(canvas.toBuffer('image/png')).webp({ quality: 82 }).toFile(file.replace(/\.pdf$/, `-${i}.webp`));
  }
  console.log(`CV: ${file}, ${doc.numPages} sayfa`);
}
