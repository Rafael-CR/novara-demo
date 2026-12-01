/**
 * Lógica pura del carrito (sin DOM ni almacenamiento).
 *
 * El carrito guarda SOLO identificadores y cantidades. Precios, nombres e imágenes se
 * obtienen siempre del catálogo publicado, así un valor manipulado en localStorage no
 * altera el total mostrado. Aun así el total es "estimado": el vendedor lo confirma.
 */
import { variantPrice } from './price';
import { isVariantAvailable } from './availability';
import type { CartLine, ProductLite } from './types';

export const DEFAULT_MAX_QTY = 10;

export const lineId = (l: Pick<CartLine, 'productId' | 'color' | 'size'>) => `${l.productId}::${l.color}::${l.size}`;

const clampQty = (qty: number, max: number) => Math.max(1, Math.min(max, Math.floor(qty) || 1));

/** Agrega una línea; si la misma variante ya existe, suma la cantidad. */
export function addLine(lines: CartLine[], line: CartLine, max = DEFAULT_MAX_QTY): CartLine[] {
  const id = lineId(line);
  const existing = lines.find((l) => lineId(l) === id);
  if (existing) {
    return lines.map((l) => (lineId(l) === id ? { ...l, qty: clampQty(l.qty + line.qty, max) } : l));
  }
  return [...lines, { ...line, qty: clampQty(line.qty, max) }];
}

export function setQty(lines: CartLine[], id: string, qty: number, max = DEFAULT_MAX_QTY): CartLine[] {
  if (qty <= 0) return removeLine(lines, id);
  return lines.map((l) => (lineId(l) === id ? { ...l, qty: clampQty(qty, max) } : l));
}

export function removeLine(lines: CartLine[], id: string): CartLine[] {
  return lines.filter((l) => lineId(l) !== id);
}

/** Valida datos leídos de localStorage (pueden venir corruptos o de una versión anterior). */
export function sanitizeLines(raw: unknown, max = DEFAULT_MAX_QTY): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const out: CartLine[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const { productId, color, size, qty } = item as Record<string, unknown>;
    if (typeof productId !== 'string' || typeof color !== 'string' || typeof size !== 'string') continue;
    const n = typeof qty === 'number' && Number.isFinite(qty) ? qty : 1;
    if (n <= 0) continue;
    const merged = addLine(out, { productId, color, size, qty: clampQty(n, max) }, max);
    out.splice(0, out.length, ...merged);
  }
  return out;
}

export interface CartItemView {
  id: string;
  line: CartLine;
  product: ProductLite;
  colorName: string;
  unitPrice: number;
  regularPrice: number;
  subtotal: number;
  available: boolean;
}

export interface CartSummary {
  items: CartItemView[];
  /** Líneas cuyo producto ya no existe en el catálogo (se descartan del total). */
  missing: CartLine[];
  count: number;
  subtotalRegular: number;
  discount: number;
  total: number;
}

export function summarize(lines: CartLine[], catalog: Map<string, ProductLite>): CartSummary {
  const items: CartItemView[] = [];
  const missing: CartLine[] = [];
  for (const line of lines) {
    const product = catalog.get(line.productId);
    const color = product?.colors.find((c) => c.id === line.color);
    if (!product || !color || !product.sizes.includes(line.size)) {
      missing.push(line);
      continue;
    }
    const { current: unitPrice, regular: regularPrice } = variantPrice(product, line.color);
    items.push({
      id: lineId(line),
      line,
      product,
      colorName: color.name,
      unitPrice,
      regularPrice,
      subtotal: round2(unitPrice * line.qty),
      available: isVariantAvailable(product, line.color, line.size),
    });
  }
  const count = items.reduce((n, i) => n + i.line.qty, 0);
  const subtotalRegular = round2(items.reduce((n, i) => n + i.regularPrice * i.line.qty, 0));
  const total = round2(items.reduce((n, i) => n + i.subtotal, 0));
  return { items, missing, count, subtotalRegular, discount: round2(subtotalRegular - total), total };
}

/** Costo de envío conocido o null si lo confirma el vendedor. */
export function shippingCost(total: number, shipping: { flatRate: number | null; freeShippingFrom: number | null }): number | null {
  if (shipping.freeShippingFrom != null && total >= shipping.freeShippingFrom) return 0;
  return shipping.flatRate;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
