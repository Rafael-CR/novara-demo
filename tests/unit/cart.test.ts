import { describe, it, expect } from 'vitest';
import { addLine, setQty, removeLine, lineId, summarize, sanitizeLines, shippingCost } from '../../src/lib/cart';
import { ply, pan, lite } from './fixtures';

const catalog = new Map([ply, pan].map((p) => [p.id, p]));

describe('carrito', () => {
  it('suma cantidades de la misma variante y separa variantes distintas', () => {
    let lines = addLine([], { productId: 'ply001', color: 'beige', size: 'M', qty: 1 });
    lines = addLine(lines, { productId: 'ply001', color: 'beige', size: 'M', qty: 1 });
    lines = addLine(lines, { productId: 'ply001', color: 'negro', size: 'M', qty: 1 });
    lines = addLine(lines, { productId: 'ply001', color: 'beige', size: 'L', qty: 1 });
    expect(lines).toHaveLength(3);
    expect(lines[0]!.qty).toBe(2);
  });

  it('respeta el máximo por línea y elimina con cantidad 0', () => {
    let lines = addLine([], { productId: 'ply001', color: 'beige', size: 'M', qty: 50 }, 10);
    expect(lines[0]!.qty).toBe(10);
    const id = lineId(lines[0]!);
    lines = setQty(lines, id, 3);
    expect(lines[0]!.qty).toBe(3);
    expect(setQty(lines, id, 0)).toHaveLength(0);
    expect(removeLine(lines, id)).toHaveLength(0);
  });

  it('calcula subtotales y total del ejemplo del requerimiento', () => {
    const lines = [
      { productId: 'ply001', color: 'beige', size: 'M', qty: 2 },
      { productId: 'pan001', color: 'negro', size: '32', qty: 1 },
    ];
    const s = summarize(lines, catalog);
    expect(s.items.map((i) => i.subtotal)).toEqual([698, 599]);
    expect(s.count).toBe(3);
    expect(s.total).toBe(1297);
    expect(s.discount).toBe(0);
  });

  it('usa el precio del catálogo y calcula descuentos', () => {
    const sale = lite({ id: 'x', salePrice: 299, price: 399 });
    const s = summarize([{ productId: 'x', color: 'beige', size: 'S', qty: 2 }], new Map([['x', sale]]));
    expect(s.total).toBe(598);
    expect(s.subtotalRegular).toBe(798);
    expect(s.discount).toBe(200);
  });

  it('descarta líneas de productos o variantes inexistentes', () => {
    const s = summarize(
      [
        { productId: 'nope', color: 'beige', size: 'M', qty: 1 },
        { productId: 'ply001', color: 'rojo', size: 'M', qty: 1 },
      ],
      catalog,
    );
    expect(s.items).toHaveLength(0);
    expect(s.missing).toHaveLength(2);
  });

  it('limpia datos corruptos de localStorage', () => {
    expect(sanitizeLines('x')).toEqual([]);
    expect(
      sanitizeLines([{ productId: 'a', color: 'b', size: 'c', qty: 2 }, { foo: 1 }, null, { productId: 'a', color: 'b', size: 'c', qty: 1 }]),
    ).toEqual([{ productId: 'a', color: 'b', size: 'c', qty: 3 }]);
  });

  it('determina el envío', () => {
    expect(shippingCost(1500, { flatRate: null, freeShippingFrom: 1499 })).toBe(0);
    expect(shippingCost(500, { flatRate: null, freeShippingFrom: 1499 })).toBeNull();
    expect(shippingCost(500, { flatRate: 120, freeShippingFrom: null })).toBe(120);
  });
});
