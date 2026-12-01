import { describe, it, expect } from 'vitest';
import { formatPrice, discountPercent, effectivePrice, isOnSale } from '../../src/lib/price';

describe('price', () => {
  it('formatea en MXN sin decimales cuando es entero', () => {
    expect(formatPrice(349)).toBe('$349 MXN');
    expect(formatPrice(1297)).toBe('$1,297 MXN');
    expect(formatPrice(12500.5)).toBe('$12,500.50 MXN');
  });
  it('calcula precio efectivo y descuento', () => {
    expect(effectivePrice({ price: 449, salePrice: 379 })).toBe(379);
    expect(effectivePrice({ price: 449, salePrice: null })).toBe(449);
    expect(discountPercent({ price: 699, salePrice: 489 })).toBe(30);
    expect(isOnSale({ price: 100, salePrice: 100 })).toBe(false);
  });
});
