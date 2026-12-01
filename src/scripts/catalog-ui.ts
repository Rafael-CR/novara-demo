/** Filtros, orden y búsqueda del listado de productos. */
import { applyFilters, sortProducts, filtersFromParams, filtersToParams, activeFilterCount, emptyFilters } from '../lib/filters';
import { iconSvg } from '../lib/icons';
import { storeConfig } from '../config/store.config';

const L = storeConfig.labels;
import type { FilterState, ProductLite, SortKey } from '../lib/types';

const root = document.querySelector<HTMLElement>('[data-listing]');
if (root) init(root);

function init(root: HTMLElement) {
  const data = JSON.parse(document.getElementById('listing-data')!.textContent!) as ProductLite[];
  const form = root.querySelector<HTMLFormElement>('[data-filters-form]')!;
  const sortSel = root.querySelector<HTMLSelectElement>('[data-sort]')!;
  const grid = root.querySelector<HTMLElement>('[data-product-grid]')!;
  const items = new Map([...grid.querySelectorAll<HTMLElement>('[data-grid-item]')].map((li) => [li.dataset.gridItem!, li]));
  const countEl = root.querySelector<HTMLElement>('[data-result-count]')!;
  const applyCount = root.querySelector<HTMLElement>('[data-apply-count]');
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  const emptyText = root.querySelector<HTMLElement>('[data-empty-text]')!;
  const defaultEmpty = emptyText.textContent;
  const chips = root.querySelector<HTMLElement>('[data-active-chips]')!;
  const fcount = root.querySelector<HTMLElement>('[data-filter-count]')!;
  const priceError = root.querySelector<HTMLElement>('[data-price-error]');
  const panel = root.querySelector<HTMLElement>('[data-filters-panel]')!;
  const openBtn = root.querySelector<HTMLButtonElement>('[data-filters-open]')!;
  const backdrop = root.querySelector<HTMLElement>('.filters-backdrop')!;
  const headerQuery = document.querySelector<HTMLElement>('[data-query-label]');

  // ----- Estado <-> formulario -----
  const writeForm = (f: FilterState) => {
    const set = (name: string, values: string[]) =>
      form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((i) => (i.checked = values.includes(i.value)));
    set('cat', f.categories);
    set('talla', f.sizes);
    set('color', f.colors);
    const q = form.querySelector<HTMLInputElement>('input[name="q"]');
    if (q) q.value = f.q;
    (form.elements.namedItem('min') as HTMLInputElement).value = f.priceMin != null ? String(f.priceMin) : '';
    (form.elements.namedItem('max') as HTMLInputElement).value = f.priceMax != null ? String(f.priceMax) : '';
    (form.elements.namedItem('disp') as HTMLInputElement).checked = f.inStock;
    (form.elements.namedItem('nuevo') as HTMLInputElement).checked = f.isNew;
    (form.elements.namedItem('oferta') as HTMLInputElement).checked = f.onSale;
    sortSel.value = f.sort;
  };

  const readForm = (): FilterState => {
    const fd = new FormData(form);
    const params = new URLSearchParams();
    const q = String(fd.get('q') ?? currentQ).trim();
    if (q) params.set('q', q);
    for (const [key, name] of [
      ['cat', 'cat'],
      ['talla', 'talla'],
      ['color', 'color'],
    ] as const) {
      const v = fd.getAll(name).map(String);
      if (v.length) params.set(key, v.join(','));
    }
    for (const k of ['min', 'max'] as const) {
      const v = String(fd.get(k) ?? '').trim();
      if (v) params.set(k, v);
    }
    for (const k of ['disp', 'nuevo', 'oferta'] as const) if (fd.get(k)) params.set(k, '1');
    params.set('orden', sortSel.value);
    return filtersFromParams(params);
  };

  // La búsqueda puede venir del encabezado aunque la página no muestre campo de búsqueda.
  let currentQ = filtersFromParams(new URLSearchParams(location.search)).q;

  // ----- Render -----
  const render = (f: FilterState, push = true) => {
    let invalidPrice = false;
    if (f.priceMin != null && f.priceMax != null && f.priceMin > f.priceMax) {
      invalidPrice = true;
      f = { ...f, priceMin: null, priceMax: null };
    }
    if (priceError) priceError.hidden = !invalidPrice;
    form.querySelectorAll<HTMLInputElement>('input[name="min"],input[name="max"]').forEach((i) => i.setAttribute('aria-invalid', String(invalidPrice)));

    const result = sortProducts(applyFilters(data, f), f.sort);
    const visible = new Set(result.map((p) => p.id));
    items.forEach((li, id) => (li.hidden = !visible.has(id)));
    result.forEach((p) => {
      const li = items.get(p.id);
      if (li) grid.append(li); // reordena según el orden elegido
    });

    const n = result.length;
    countEl.textContent = `${n} ${n === 1 ? L.item : L.items}${f.q ? ` para «${f.q}»` : ''}`;
    if (applyCount) applyCount.textContent = String(n);
    empty.hidden = n > 0;
    grid.hidden = n === 0;
    emptyText.textContent = f.q && n === 0 ? `No encontramos ${L.items} para «${f.q}». Revisa la ortografía o prueba con otra palabra.` : defaultEmpty;
    if (headerQuery) {
      headerQuery.hidden = !f.q;
      headerQuery.querySelector('span')!.textContent = f.q;
    }

    const active = activeFilterCount(f);
    fcount.hidden = active === 0;
    fcount.textContent = `(${active})`;
    renderChips(f);

    if (push) {
      const params = filtersToParams(f);
      const qs = params.toString();
      history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}`);
    }
  };

  const renderChips = (f: FilterState) => {
    const list: { label: string; remove: () => FilterState }[] = [];
    const label = (name: string, value: string) =>
      form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${CSS.escape(value)}"]`)?.closest('label')?.textContent?.replace(/\(\d+\)/, '').trim() ?? value;
    if (f.q) list.push({ label: `Búsqueda: ${f.q}`, remove: () => ({ ...f, q: '' }) });
    f.categories.forEach((c) => list.push({ label: label('cat', c), remove: () => ({ ...f, categories: f.categories.filter((x) => x !== c) }) }));
    f.sizes.forEach((s) => list.push({ label: `${L.size}: ${s}`, remove: () => ({ ...f, sizes: f.sizes.filter((x) => x !== s) }) }));
    f.colors.forEach((c) => list.push({ label: label('color', c), remove: () => ({ ...f, colors: f.colors.filter((x) => x !== c) }) }));
    if (f.priceMin != null) list.push({ label: `Desde $${f.priceMin}`, remove: () => ({ ...f, priceMin: null }) });
    if (f.priceMax != null) list.push({ label: `Hasta $${f.priceMax}`, remove: () => ({ ...f, priceMax: null }) });
    if (f.inStock) list.push({ label: 'Solo disponibles', remove: () => ({ ...f, inStock: false }) });
    if (f.isNew) list.push({ label: 'Nuevos', remove: () => ({ ...f, isNew: false }) });
    if (f.onSale) list.push({ label: 'En oferta', remove: () => ({ ...f, onSale: false }) });
    chips.replaceChildren(
      ...list.map((c) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'active-chip';
        b.setAttribute('aria-label', `Quitar filtro ${c.label}`);
        b.innerHTML = `<span></span>${iconSvg('close', 14)}`;
        b.querySelector('span')!.textContent = c.label;
        b.addEventListener('click', () => {
          const next = c.remove();
          currentQ = next.q;
          writeForm(next);
          render(next);
        });
        li.append(b);
        return li;
      }),
    );
  };

  // ----- Eventos -----
  let debounce: number | undefined;
  form.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    window.clearTimeout(debounce);
    const run = () => {
      if (t.name === 'q') currentQ = t.value.trim();
      render(readForm());
    };
    if (t.type === 'search' || t.type === 'number') debounce = window.setTimeout(run, 250);
    else run();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  sortSel.addEventListener('change', () => render(readForm()));
  root.querySelectorAll('[data-filters-reset]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.preventDefault();
      currentQ = '';
      const f = { ...emptyFilters(), sort: sortSel.value as SortKey };
      writeForm(f);
      render(f);
    }),
  );

  // Panel de filtros en móvil
  const mq = matchMedia('(min-width: 1024px)');
  const setOpen = (open: boolean) => {
    panel.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    openBtn.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('has-dialog', open);
    if (open) {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      panel.querySelector<HTMLElement>('input, button')?.focus();
    } else {
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
    }
  };
  openBtn.addEventListener('click', () => setOpen(true));
  root.querySelectorAll('[data-filters-close]').forEach((b) =>
    b.addEventListener('click', () => {
      if (!panel.classList.contains('is-open')) return;
      setOpen(false);
      openBtn.focus();
    }),
  );
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('is-open')) {
      setOpen(false);
      openBtn.focus();
    }
    // Mantener el foco dentro del panel en móvil
    if (e.key === 'Tab' && panel.classList.contains('is-open')) {
      const f = [...panel.querySelectorAll<HTMLElement>('input, button, select, a[href]')].filter((el) => el.offsetParent !== null);
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last?.focus());
      else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first?.focus());
    }
  });
  mq.addEventListener('change', () => mq.matches && setOpen(false));

  // Estado inicial desde la URL
  const initial = filtersFromParams(new URLSearchParams(location.search));
  writeForm(initial);
  render(initial, false);
}
