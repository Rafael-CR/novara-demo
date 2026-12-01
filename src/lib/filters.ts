import { fromPrice, discountPercent, isOnSale } from './price';
import { isSoldOut, isVariantAvailable } from './availability';
import { matchesQuery } from './search';
import type { FilterState, ProductLite, SortKey } from './types';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Destacados' },
  { value: 'newest', label: 'Más recientes' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'name', label: 'Orden alfabético' },
  { value: 'discount', label: 'Mayor descuento' },
];

export const emptyFilters = (): FilterState => ({
  q: '',
  categories: [],
  sizes: [],
  colors: [],
  priceMin: null,
  priceMax: null,
  inStock: false,
  isNew: false,
  onSale: false,
  sort: 'featured',
});

export function applyFilters(products: ProductLite[], f: FilterState): ProductLite[] {
  return products.filter((p) => {
    if (f.q && !matchesQuery(p.searchText, f.q)) return false;
    if (f.categories.length && !f.categories.includes(p.category)) return false;
    if (f.sizes.length && !p.sizes.some((s) => f.sizes.includes(s))) return false;
    if (f.colors.length && !p.colors.some((c) => f.colors.includes(c.id))) return false;
    const price = fromPrice(p).current;
    if (f.priceMin != null && price < f.priceMin) return false;
    if (f.priceMax != null && price > f.priceMax) return false;
    if (f.isNew && !p.isNew) return false;
    if (f.onSale && !isOnSale(p)) return false;
    if (f.inStock) {
      if (isSoldOut(p)) return false;
      // Si hay filtros de talla/color, exige que exista una combinación disponible que los cumpla.
      if (f.sizes.length || f.colors.length) {
        const colors = f.colors.length ? p.colors.filter((c) => f.colors.includes(c.id)) : p.colors;
        const sizes = f.sizes.length ? p.sizes.filter((s) => f.sizes.includes(s)) : p.sizes;
        if (!colors.some((c) => sizes.some((s) => isVariantAvailable(p, c.id, s)))) return false;
      }
    }
    return true;
  });
}

export function sortProducts(products: ProductLite[], sort: SortKey): ProductLite[] {
  const list = [...products];
  const byName = (a: ProductLite, b: ProductLite) => a.name.localeCompare(b.name, 'es');
  // Los agotados siempre al final para no estorbar la compra.
  const soldOutLast = (a: ProductLite, b: ProductLite) => Number(isSoldOut(a)) - Number(isSoldOut(b));
  const cmp: Record<SortKey, (a: ProductLite, b: ProductLite) => number> = {
    featured: (a, b) => soldOutLast(a, b) || Number(b.featured) - Number(a.featured) || b.createdAt - a.createdAt,
    newest: (a, b) => soldOutLast(a, b) || b.createdAt - a.createdAt,
    'price-asc': (a, b) => soldOutLast(a, b) || fromPrice(a).current - fromPrice(b).current || byName(a, b),
    'price-desc': (a, b) => soldOutLast(a, b) || fromPrice(b).current - fromPrice(a).current || byName(a, b),
    name: (a, b) => byName(a, b),
    discount: (a, b) => soldOutLast(a, b) || discountPercent(b) - discountPercent(a) || byName(a, b),
  };
  return list.sort(cmp[sort] ?? cmp.featured);
}

const list = (v: string | null) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
const num = (v: string | null) => {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** Lee filtros desde la URL (?q=&cat=&talla=&color=&min=&max=&disp=1&nuevo=1&oferta=1&orden=). */
export function filtersFromParams(params: URLSearchParams): FilterState {
  const sort = params.get('orden') as SortKey | null;
  return {
    q: (params.get('q') ?? '').slice(0, 80),
    categories: list(params.get('cat')),
    sizes: list(params.get('talla')),
    colors: list(params.get('color')),
    priceMin: num(params.get('min')),
    priceMax: num(params.get('max')),
    inStock: params.get('disp') === '1',
    isNew: params.get('nuevo') === '1',
    onSale: params.get('oferta') === '1',
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as SortKey) : 'featured',
  };
}

export function filtersToParams(f: FilterState): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.categories.length) p.set('cat', f.categories.join(','));
  if (f.sizes.length) p.set('talla', f.sizes.join(','));
  if (f.colors.length) p.set('color', f.colors.join(','));
  if (f.priceMin != null) p.set('min', String(f.priceMin));
  if (f.priceMax != null) p.set('max', String(f.priceMax));
  if (f.inStock) p.set('disp', '1');
  if (f.isNew) p.set('nuevo', '1');
  if (f.onSale) p.set('oferta', '1');
  if (f.sort !== 'featured') p.set('orden', f.sort);
  return p;
}

/** Cuenta filtros activos (sin contar búsqueda ni orden). */
export function activeFilterCount(f: FilterState): number {
  return (
    f.categories.length + f.sizes.length + f.colors.length + (f.priceMin != null ? 1 : 0) + (f.priceMax != null ? 1 : 0) + Number(f.inStock) + Number(f.isNew) + Number(f.onSale)
  );
}
