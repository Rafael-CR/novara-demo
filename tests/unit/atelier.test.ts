import { describe, it, expect } from 'vitest';
import { variantPrice, fromPrice, depositAmount } from '../../src/lib/price';
import { summarize } from '../../src/lib/cart';
import { buildOrderMessage } from '../../src/lib/whatsapp';
import { applyFilters, sortProducts, emptyFilters } from '../../src/lib/filters';
import { lite } from './fixtures';

// Vestido con precio distinto por tela (base 11,500; seda 12,900; terciopelo 13,900)
const gown = lite({
  id: 'vestido-aurora',
  sku: 'VGA001',
  name: 'Vestido Aurora',
  price: 11500,
  priceByColor: { 'saten-negro': 12900, 'terciopelo-esmeralda': 13900 },
  colors: [
    { id: 'saten-negro', name: 'Satén de seda · Negro', hex: '#151515' },
    { id: 'crepe-marfil', name: 'Crepé · Marfil', hex: '#EFE8DA' },
    { id: 'terciopelo-esmeralda', name: 'Terciopelo · Esmeralda', hex: '#1F4D3A' },
  ],
  sizes: ['A la medida', 'S', 'M'],
});
// Blazer en oferta (5,400 → 4,590, -15 %) con una tela más cara
const blazer = lite({ id: 'blazer', price: 5400, salePrice: 4590, priceByColor: { 'lana-camel': 6000 }, colors: [{ id: 'lana-negra', name: 'Lana', hex: '#111111' }, { id: 'lana-camel', name: 'Camel', hex: '#B48A5E' }] });

describe('precio por tela', () => {
  it('usa el precio de la tela o el base', () => {
    expect(variantPrice(gown, 'saten-negro')).toEqual({ regular: 12900, current: 12900 });
    expect(variantPrice(gown, 'crepe-marfil')).toEqual({ regular: 11500, current: 11500 });
  });
  it('aplica el mismo % de oferta a todas las telas', () => {
    expect(variantPrice(blazer, 'lana-negra')).toEqual({ regular: 5400, current: 4590 });
    expect(variantPrice(blazer, 'lana-camel')).toEqual({ regular: 6000, current: 5100 });
  });
  it('calcula el precio "desde"', () => {
    expect(fromPrice(gown).current).toBe(11500);
    expect(fromPrice(blazer).current).toBe(4590);
  });
  it('calcula el anticipo', () => {
    expect(depositAmount(12900, 50)).toBe(6450);
    expect(depositAmount(12901, 50)).toBe(6451);
    expect(depositAmount(1000, null)).toBe(1000);
  });
  it('el carrito usa el precio de la tela elegida', () => {
    const s = summarize(
      [
        { productId: 'vestido-aurora', color: 'terciopelo-esmeralda', size: 'A la medida', qty: 1 },
        { productId: 'blazer', color: 'lana-camel', size: 'M', qty: 1 },
      ],
      new Map([gown, blazer].map((p) => [p.id, p])),
    );
    expect(s.total).toBe(13900 + 5100);
    expect(s.discount).toBe(900);
  });
  it('filtra y ordena por precio "desde"', () => {
    expect(applyFilters([gown, blazer], { ...emptyFilters(), priceMax: 5000 }).map((p) => p.id)).toEqual(['blazer']);
    expect(sortProducts([gown, blazer], 'price-asc').map((p) => p.id)).toEqual(['blazer', 'vestido-aurora']);
  });
});

describe('mensaje de solicitud con cita y anticipo', () => {
  it('usa las etiquetas Tela/Medidas, agrega la cita y el anticipo', () => {
    const s = summarize([{ productId: 'vestido-aurora', color: 'saten-negro', size: 'A la medida', qty: 1 }], new Map([[gown.id, gown]]));
    const msg = buildOrderMessage(s.items, s.total, {
      storeName: 'NOVARA Atelier',
      greeting: 'Hola, me gustaría solicitar una cotización y agendar una cita en {store}:',
      closing: '¿Podrían confirmar el presupuesto y la disponibilidad para la cita?',
      labels: { color: 'Tela', size: 'Medidas' },
      details: [
        ['Nombre', 'Ana'],
        ['Tipo de cita', 'Toma de medidas'],
        ['Horario', ''],
      ],
      deposit: { percent: 50, amount: 6450 },
    });
    expect(msg).toContain('Medidas: A la medida');
    expect(msg).toContain('Tela: Satén de seda · Negro');
    expect(msg).toContain('Precio unitario: $12,900 MXN');
    expect(msg).toContain('Nombre: Ana\nTipo de cita: Toma de medidas\n');
    expect(msg).not.toContain('Horario');
    expect(msg).toContain('Total estimado: $12,900 MXN.\nAnticipo (50 %): $6,450 MXN.');
  });
  it('genera solo la solicitud de cita cuando no hay piezas', () => {
    const msg = buildOrderMessage([], 0, { storeName: 'NOVARA Atelier', greeting: 'Hola, quiero una cita en {store}:', closing: '¿Hay disponibilidad?', details: [['Modalidad', 'A domicilio (CDMX)']] });
    expect(msg).toBe('Hola, quiero una cita en NOVARA Atelier:\n\nModalidad: A domicilio (CDMX)\n\n¿Hay disponibilidad?');
  });
});
