import type { ProductLite } from './types';

export const variantKey = (color: string, size: string) => `${color}|${size}`;

type AvailabilityData = Pick<ProductLite, 'unavailable' | 'soldOutByDefault' | 'available' | 'colors' | 'sizes'>;

/** Disponibilidad informativa de una combinación color/talla. */
export function isVariantAvailable(p: AvailabilityData, color: string, size: string): boolean {
  if (!p.colors.some((c) => c.id === color) || !p.sizes.includes(size)) return false;
  const key = variantKey(color, size);
  return p.soldOutByDefault ? p.available.includes(key) : !p.unavailable.includes(key);
}

export function isColorAvailable(p: AvailabilityData, color: string): boolean {
  return p.sizes.some((s) => isVariantAvailable(p, color, s));
}

export function isSizeAvailableInAnyColor(p: AvailabilityData, size: string): boolean {
  return p.colors.some((c) => isVariantAvailable(p, c.id, size));
}

/** El producto no tiene ninguna variante disponible. */
export function isSoldOut(p: AvailabilityData): boolean {
  return !p.colors.some((c) => isColorAvailable(p, c.id));
}

/** Link de pago para una variante: el específico si existe, si no el del producto. */
export function paymentLinkFor(p: Pick<ProductLite, 'paymentLink' | 'variantPaymentLinks'>, color: string, size: string): string | null {
  return p.variantPaymentLinks[variantKey(color, size)] ?? p.paymentLink ?? null;
}
