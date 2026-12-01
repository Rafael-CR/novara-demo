import { describe, it, expect } from 'vitest';
import { applyFilters, sortProducts, emptyFilters, filtersFromParams, filtersToParams } from '../../src/lib/filters';
import { isVariantAvailable, isSoldOut } from '../../src/lib/availability';
import { matchesQuery, normalize } from '../../src/lib/search';
import { lite } from './fixtures';

const a = lite({ id: 'a', name: 'Bomber', price: 1299, category: 'chamarras', featured: true, createdAt: 1, sizes: ['S', 'M'] });
const b = lite({ id: 'b', name: 'Agua', price: 300, salePrice: 200, category: 'playeras', createdAt: 3, isNew: true });
const c = lite({ id: 'c', name: 'Camisa', price: 700, category: 'camisas', createdAt: 2, soldOutByDefault: true });
const d = lite({ id: 'd', name: 'Duo', price: 500, category: 'playeras', createdAt: 4, unavailable: ['negro|S', 'negro|M', 'negro|L'] });
const all = [a, b, c, d];

describe('filtros', () => {
  it('combina categoría, oferta y rango de precio', () => {
    expect(applyFilters(all, { ...emptyFilters(), categories: ['playeras'] }).map((p) => p.id)).toEqual(['b', 'd']);
    expect(applyFilters(all, { ...emptyFilters(), onSale: true }).map((p) => p.id)).toEqual(['b']);
    expect(applyFilters(all, { ...emptyFilters(), priceMin: 250, priceMax: 800 }).map((p) => p.id)).toEqual(['c', 'd']);
    expect(applyFilters(all, { ...emptyFilters(), categories: ['playeras'], isNew: true }).map((p) => p.id)).toEqual(['b']);
  });

  it('disponibilidad respeta talla y color', () => {
    expect(applyFilters(all, { ...emptyFilters(), inStock: true }).map((p) => p.id)).toEqual(['a', 'b', 'd']);
    expect(applyFilters(all, { ...emptyFilters(), inStock: true, colors: ['negro'] }).map((p) => p.id)).toEqual(['a', 'b']);
    expect(applyFilters(all, { ...emptyFilters(), sizes: ['L'] }).map((p) => p.id)).toEqual(['b', 'c', 'd']);
  });

  it('ordena y deja agotados al final', () => {
    expect(sortProducts(all, 'price-asc').map((p) => p.id)).toEqual(['b', 'd', 'a', 'c']);
    expect(sortProducts(all, 'price-desc').map((p) => p.id)).toEqual(['a', 'd', 'b', 'c']);
    expect(sortProducts(all, 'newest').map((p) => p.id)).toEqual(['d', 'b', 'a', 'c']);
    expect(sortProducts(all, 'featured')[0]!.id).toBe('a');
    expect(sortProducts(all, 'name').map((p) => p.id)).toEqual(['b', 'a', 'c', 'd']);
    expect(sortProducts(all, 'discount')[0]!.id).toBe('b');
  });

  it('serializa y lee filtros desde la URL', () => {
    const f = { ...emptyFilters(), q: 'hoodie', categories: ['sudaderas'], sizes: ['M', 'L'], priceMax: 900, onSale: true, sort: 'price-asc' as const };
    const params = filtersToParams(f);
    expect(params.toString()).toBe('q=hoodie&cat=sudaderas&talla=M%2CL&max=900&oferta=1&orden=price-asc');
    expect(filtersFromParams(params)).toEqual(f);
    expect(filtersFromParams(new URLSearchParams('orden=hack&min=-5')).sort).toBe('featured');
  });
});

describe('disponibilidad', () => {
  it('evalúa variantes', () => {
    expect(isVariantAvailable(d, 'negro', 'S')).toBe(false);
    expect(isVariantAvailable(d, 'beige', 'S')).toBe(true);
    expect(isVariantAvailable(d, 'rojo', 'S')).toBe(false);
    expect(isSoldOut(c)).toBe(true);
    expect(isSoldOut(lite({ soldOutByDefault: true, available: ['beige|M'] }))).toBe(false);
  });
});

describe('búsqueda', () => {
  it('ignora acentos, mayúsculas y plurales', () => {
    expect(normalize('PANTALÓN Cargo')).toBe('pantalon cargo');
    expect(matchesQuery('pantalon cargo urban', 'Pantalones')).toBe(true);
    expect(matchesQuery('playera oversize algodon', 'playeras algodón')).toBe(true);
    expect(matchesQuery('playera oversize', 'chamarra')).toBe(false);
    expect(matchesQuery('x', '   ')).toBe(true);
  });
});
