// Small helpers around pdf.js, used while building. Nothing here reaches the visitor.
import { readFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const base = new URL('../node_modules/pdfjs-dist/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
export const openPdf = async (file) =>
  getDocument({ data: new Uint8Array(await readFile(file)), standardFontDataUrl: `${base}standard_fonts/`, verbosity: 0 }).promise;

export async function pdfText(file) {
  const doc = await openPdf(file);
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('') + '\n';
  return text;
}
