/** Drafts and "Doldur" notes show up in `npm run dev` and `SHOW_DRAFTS=1 npm run build`, never on the published site. */
export const showDrafts: boolean = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';
