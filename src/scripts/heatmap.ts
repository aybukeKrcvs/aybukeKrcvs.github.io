// Reads out one hour of the heatmap. The numbers are fetched on first use only.
const map = document.querySelector<HTMLElement>('[data-heatmap]');
if (map) {
  const out = document.querySelector<HTMLElement>('[data-heatmap-out]')!;
  const cursor = map.querySelector<SVGRectElement>('[data-cursor]')!;
  const lang = document.documentElement.lang;
  const date = new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' });
  const number = new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-GB');
  let data: Promise<number[]> | undefined;
  let day = 192;
  let hour = 14;

  const load = () =>
    (data ??= fetch(map.dataset.heatmap!).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json().then((j) => j.hours as number[]);
    }));

  const show = async () => {
    cursor.setAttribute('x', String(day));
    cursor.setAttribute('y', String(hour));
    cursor.setAttribute('visibility', 'visible');
    const [d, h] = [day, hour];
    try {
      const value = (await load())[d * 24 + h];
      if (value === undefined || d !== day || h !== hour) return;
      const hh = `${String(h).padStart(2, '0')}.00`;
      out.textContent = `${date.format(Date.UTC(2024, 0, 1 + d))}, ${lang === 'tr' ? hh : hh.replace('.', ':')}: ${number.format(value)} MWh`;
    } catch {
      out.textContent = map.dataset.error!;
      data = undefined;
    }
  };

  map.addEventListener('pointermove', (e) => {
    const box = map.getBoundingClientRect();
    day = Math.min(365, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * 366)));
    hour = Math.min(23, Math.max(0, Math.floor(((e.clientY - box.top) / box.height) * 24)));
    void show();
  });
  map.addEventListener('focus', () => void show());
  map.addEventListener('blur', () => cursor.setAttribute('visibility', 'hidden'));
  map.addEventListener('pointerleave', () => { if (document.activeElement !== map) cursor.setAttribute('visibility', 'hidden'); });
  map.addEventListener('keydown', (e) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], PageUp: [-7, 0], PageDown: [7, 0] };
    const move = step[e.key];
    if (!move) return;
    e.preventDefault();
    day = Math.min(365, Math.max(0, day + move[0]));
    hour = Math.min(23, Math.max(0, hour + move[1]));
    void show();
  });
}
