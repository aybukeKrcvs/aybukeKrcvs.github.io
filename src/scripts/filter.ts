// Search and filtering for the project and certification lists.
// The list is complete in the HTML; without JavaScript the form is not shown and
// every item is still visible. State lives in the address, so a filtered list can be shared.
const fold = (s: string) =>
  s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-filter]')) {
  const list = document.getElementById(form.dataset.filter!)!;
  const count = form.querySelector<HTMLElement>('[data-count]')!;
  const clear = form.querySelector<HTMLButtonElement>('[data-clear]')!;
  const empty = document.querySelector<HTMLElement>(`[data-empty="${form.dataset.filter}"]`)!;
  const items = [...list.querySelectorAll<HTMLElement>('[data-facets]')].map((el) => ({
    el,
    text: fold(el.dataset.text ?? ''),
    facets: JSON.parse(el.dataset.facets!) as Record<string, string[]>,
  }));

  const read = () => {
    const chosen = new Map<string, Set<string>>();
    let query = '';
    let sort = '';
    for (const [name, value] of new FormData(form)) {
      if (typeof value !== 'string' || !value.trim()) continue;
      if (name === 'q') query = value;
      else if (name === 'sort') sort = value;
      else chosen.set(name, (chosen.get(name) ?? new Set()).add(value));
    }
    return { query, chosen, sort };
  };

  // Pinned projects lead only in the untouched list. A filter, a search or a chosen order turns them off.
  const sortable = !!form.elements.namedItem('sort');
  const initial = items.map((i) => i.el);
  const rank = (el: HTMLElement) => Number(el.dataset.rank);
  const orders: Record<string, (a: HTMLElement, b: HTMLElement) => number> = {
    newest: (a, b) => rank(a) - rank(b),
    oldest: (a, b) => Number(b.dataset.dated !== undefined) - Number(a.dataset.dated !== undefined) || rank(b) - rank(a),
    name: (a, b) => a.dataset.name!.localeCompare(b.dataset.name!, document.documentElement.lang),
  };
  const arrange = (order: string) => {
    const compare = orders[order];
    const wanted = compare ? [...initial].sort(compare) : initial;
    if (wanted.some((el, i) => list.children[i] !== el)) list.append(...wanted);
    for (const label of list.querySelectorAll<HTMLElement>('[data-pin-label]')) label.hidden = !!compare;
  };

  const update = (writeUrl = true) => {
    const { query, chosen, sort } = read();
    const words = fold(query).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const { el, text, facets } of items) {
      // Any tag inside one group is enough; every group that has a choice must match.
      const ok =
        words.every((w) => text.includes(w)) &&
        [...chosen].every(([group, values]) => facets[group]?.some((v) => values.has(v)));
      el.hidden = !ok;
      // The same project on the timeline follows along.
      const twin = el.dataset.id && document.querySelector<HTMLElement>(`[data-ref="${el.dataset.id}"]`);
      if (twin) twin.hidden = !ok;
      if (ok) shown += 1;
    }
    count.textContent = count.dataset.count!.replace('{n}', String(shown)).replace('{total}', String(items.length));
    if (sortable) arrange(sort || (query || chosen.size ? 'newest' : ''));
    empty.hidden = shown > 0;
    clear.hidden = !query && chosen.size === 0;
    if (!writeUrl) return;
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (sort) params.set('sort', sort);
    for (const [group, values] of chosen) for (const v of values) params.append(group, v);
    const qs = params.toString();
    try { history.replaceState(null, '', qs ? `?${qs}` : location.pathname); } catch { /* sandboxed frame */ }
  };

  const params = new URLSearchParams(location.search);
  for (const field of form.elements) {
    if (field instanceof HTMLInputElement && field.type === 'checkbox') {
      field.checked = params.getAll(field.name).includes(field.value);
      if (field.checked) field.closest('details')?.setAttribute('open', '');
    } else if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
      field.value = params.get(field.name) ?? '';
      if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.value = '';
    }
  }
  form.addEventListener('input', () => update());
  form.addEventListener('submit', (e) => e.preventDefault());
  clear.addEventListener('click', () => {
    for (const field of form.elements) {
      if (field instanceof HTMLInputElement) field.type === 'checkbox' ? (field.checked = false) : (field.value = '');
      if (field instanceof HTMLSelectElement && field.name !== 'sort') field.value = '';
    }
    update();
    form.querySelector<HTMLInputElement>('input[type=search]')?.focus();
  });
  update(false);
}
