/** Plantillas compartidas para el resumen del pedido (carrito, pedido, pago simulado). */
import { formatPrice, depositAmount } from '../lib/price';
import { shippingCost, type CartSummary } from '../lib/cart';
import { storeConfig } from '../config/store.config';
import { iconSvg } from '../lib/icons';
import { url } from '../lib/url';
import { esc } from './runtime';

const L = storeConfig.labels;

export function summaryHtml(s: CartSummary): string {
  const ship = shippingCost(s.total, storeConfig.shipping);
  const free = storeConfig.shipping.freeShippingFrom;
  const remaining = free != null && s.total < free ? free - s.total : 0;
  const grand = s.total + (ship ?? 0);
  const dep = storeConfig.pricing.depositPercent;
  return `<dl class="summary">
    <div><dt>Piezas</dt><dd>${s.count}</dd></div>
    <div><dt>Subtotal</dt><dd>${formatPrice(s.subtotalRegular)}</dd></div>
    ${s.discount > 0 ? `<div class="summary__discount"><dt>Descuentos aplicados</dt><dd>−${formatPrice(s.discount)}</dd></div>` : ''}
    <div><dt>Entrega</dt><dd>${ship === 0 ? 'Gratis' : ship != null ? formatPrice(ship) : '<span class="summary__pending">Se confirma con el atelier</span>'}</dd></div>
    <div class="summary__total"><dt>Total estimado</dt><dd>${formatPrice(grand)}</dd></div>
    ${dep != null ? `<div class="summary__deposit pkg-2-only"><dt>Anticipo para apartar (${dep} %)</dt><dd>${formatPrice(depositAmount(grand, dep))}</dd></div>` : ''}
  </dl>
  ${remaining > 0 ? `<p class="summary__free">${iconSvg('truck', 18)}<span>Te faltan <strong>${formatPrice(remaining)}</strong> para obtener envío gratis.</span></p>` : ''}
  <p class="small muted">Precios de referencia en ${storeConfig.currency} con IVA incluido. El presupuesto final se confirma en tu cita.</p>`;
}

export function missingNotice(s: CartSummary): string {
  if (!s.missing.length) return '';
  return `<div class="alert alert--warn" role="status">${iconSvg('alert', 20)}<p>${s.missing.length === 1 ? 'Una pieza de tu selección ya no está' : `${s.missing.length} piezas de tu selección ya no están`} disponible${s.missing.length === 1 ? '' : 's'} en el catálogo y se omitió del total.</p></div>`;
}

export function unavailableNotice(s: CartSummary): string {
  const n = s.items.filter((i) => !i.available).length;
  if (!n) return '';
  return `<div class="alert alert--warn" role="status">${iconSvg('alert', 20)}<p>${n === 1 ? 'Un artículo aparece' : `${n} artículos aparecen`} como no disponible según la última actualización del catálogo. Puedes enviarlo de todos modos y el vendedor te confirmará.</p></div>`;
}

export function emptyCartHtml(): string {
  return `<div class="empty-state">${iconSvg('bag', 48)}<p class="empty-state__title">${L.cart} está vacía</p><p>Agrega piezas desde el catálogo para preparar tu solicitud.</p><a class="btn btn--primary" href="${url('/catalogo/')}">Explorar catálogo</a></div>`;
}

export function loadErrorHtml(): string {
  return `<div class="empty-state">${iconSvg('alert', 40)}<p class="empty-state__title">Error al cargar el contenido</p><p>No pudimos cargar la información del catálogo. Revisa tu conexión e inténtalo de nuevo.</p><button type="button" class="btn btn--outline" onclick="location.reload()">Reintentar</button></div>`;
}

export function compactItemsHtml(s: CartSummary): string {
  return `<ul class="order-items" role="list">${s.items
    .map(
      (i) => `<li class="order-item">
      <img src="${i.product.image}" alt="" width="56" height="70" loading="lazy">
      <div><p class="order-item__name">${esc(i.product.name)}</p><p class="order-item__meta">${esc(i.colorName)} · ${esc(i.line.size)} · ${i.line.qty} × ${formatPrice(i.unitPrice)}</p></div>
      <span class="order-item__price">${formatPrice(i.subtotal)}</span>
    </li>`,
    )
    .join('')}</ul>`;
}
