import type { ProductLite } from './types';

const nf = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });

/** Formato de precio: "$1,297 MXN" (sin decimales cuando el importe es entero). */
export function formatPrice(amount: number, currency = 'MXN'): string {
  const rounded = Math.round(amount * 100) / 100;
  const text = Number.isInteger(rounded)
    ? nf.format(rounded)
    : new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(rounded);
  return `$${text} ${currency}`;
}

type Priced = Pick<ProductLite, 'price' | 'salePrice'> | { price: number; salePrice?: number | null };

export function effectivePrice(p: Priced): number {
  return p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price;
}

export function isOnSale(p: Priced): boolean {
  return p.salePrice != null && p.salePrice < p.price;
}

/** Porcentaje de descuento redondeado (0 si no hay oferta). */
export function discountPercent(p: Priced): number {
  if (!isOnSale(p)) return 0;
  return Math.round((1 - (p.salePrice as number) / p.price) * 100);
}

/**
 * Precio de una variante (color/tela). Si el producto está en oferta, el mismo porcentaje
 * de descuento se aplica a todas las telas.
 */
export function variantPrice(p: Pick<ProductLite, 'price' | 'salePrice' | 'priceByColor'>, color: string): { regular: number; current: number } {
  const regular = p.priceByColor[color] ?? p.price;
  if (!isOnSale(p)) return { regular, current: regular };
  return { regular, current: Math.round((regular * (p.salePrice as number)) / p.price) };
}

/** Anticipo según porcentaje (redondeado a pesos). `null` = pago total. */
export function depositAmount(total: number, percent: number | null): number {
  return percent == null ? total : Math.round((total * percent) / 100);
}

/** Precio "desde": el menor precio vigente entre todas las telas/colores. */
export function fromPrice(p: Pick<ProductLite, 'price' | 'salePrice' | 'priceByColor'> & { colors: { id: string }[] | string[] }): { current: number; regular: number } {
  const ids = p.colors.map((c) => (typeof c === 'string' ? c : c.id));
  return ids.map((id) => variantPrice(p, id)).reduce((a, b) => (b.current < a.current ? b : a), variantPrice(p, ids[0] ?? ''));
}
