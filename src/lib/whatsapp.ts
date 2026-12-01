import { formatPrice } from './price';
import type { CartItemView } from './cart';

export interface OrderMessageOptions {
  storeName: string;
  greeting: string; // admite {store}
  closing: string;
  currency?: string;
  shipping?: number | null;
  /** Nombres de las opciones de variante (ej. "Color"/"Talla" o "Tela"/"Medidas"). */
  labels?: { color: string; size: string };
  /** Datos adicionales que el comprador decide compartir (no se almacenan): [etiqueta, valor]. */
  details?: [string, string][];
  /** Anticipo a pagar (paquete 2), si aplica. */
  deposit?: { percent: number; amount: number } | null;
}

/**
 * Mensaje de pedido para WhatsApp. Formato:
 *
 *   Hola, me gustaría realizar el siguiente pedido en NOVARA:
 *
 *   Producto: Playera Oversize Essential
 *   Código: PLY001
 *   ...
 *   Total estimado: $1,297 MXN.
 *
 *   ¿Podrían confirmar disponibilidad y costo de envío?
 */
export function buildOrderMessage(items: Pick<CartItemView, 'product' | 'colorName' | 'line' | 'unitPrice' | 'subtotal'>[], total: number, opts: OrderMessageOptions): string {
  const cur = opts.currency ?? 'MXN';
  const labels = opts.labels ?? { color: 'Color', size: 'Talla' };
  const blocks = items.map((i) =>
    [
      `Producto: ${i.product.name}`,
      `Código: ${i.product.sku}`,
      `${labels.size}: ${i.line.size}`,
      `${labels.color}: ${i.colorName}`,
      `Cantidad: ${i.line.qty}`,
      `Precio unitario: ${formatPrice(i.unitPrice, cur)}`,
      `Subtotal: ${formatPrice(i.subtotal, cur)}`,
    ].join('\n'),
  );
  const lines = [opts.greeting.replace('{store}', opts.storeName), ''];
  if (blocks.length) lines.push(blocks.join('\n\n'), '');
  const extra = (opts.details ?? []).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  if (extra.length) lines.push(...extra, '');
  if (blocks.length) {
    if (opts.shipping === 0) lines.push('Envío: gratis', '');
    else if (typeof opts.shipping === 'number') lines.push(`Envío: ${formatPrice(opts.shipping, cur)}`, '');
    const grand = total + (typeof opts.shipping === 'number' ? opts.shipping : 0);
    lines.push(`Total estimado: ${formatPrice(grand, cur)}.`);
    if (opts.deposit) lines.push(`Anticipo (${opts.deposit.percent} %): ${formatPrice(opts.deposit.amount, cur)}.`);
    lines.push('');
  }
  lines.push(opts.closing);
  return lines.join('\n');
}

/** Mensaje para consultar disponibilidad de un producto. */
export function buildInquiryMessage(p: { name: string; sku: string; url: string }, color?: string, size?: string, labels = { color: 'color', size: 'talla' }): string {
  const parts = [`Hola, me interesa la pieza ${p.name} (código ${p.sku}).`];
  const sel = [color && `${labels.color.toLowerCase()} ${color}`, size && `${labels.size.toLowerCase()}: ${size}`].filter(Boolean).join(', ');
  parts.push(sel ? `Me gustaría más información (${sel}).` : 'Me gustaría más información.');
  parts.push(p.url);
  return parts.join('\n');
}

/** Enlace universal de WhatsApp (funciona en móvil y escritorio). */
export function whatsappLink(phone: string, text = ''): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
