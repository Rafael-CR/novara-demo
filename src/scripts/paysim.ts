/** Pasarela de pago simulada (solo demo). No solicita ni procesa datos bancarios. */
import { cart, cartSummary, loadCatalog, toast, esc } from './runtime';
import { compactItemsHtml, emptyCartHtml, loadErrorHtml } from './cart-view';
import { summarize } from '../lib/cart';
import { formatPrice, depositAmount } from '../lib/price';
import { storeConfig } from '../config/store.config';
import { isVariantAvailable } from '../lib/availability';
import { url } from '../lib/url';
import type { CartSummary } from '../lib/cart';

const root = document.querySelector<HTMLElement>('[data-paysim]');
if (root) init(root);

async function init(root: HTMLElement) {
  const body = root.querySelector<HTMLElement>('[data-paysim-body]')!;
  const actions = root.querySelector<HTMLElement>('[data-paysim-actions]')!;
  const params = new URLSearchParams(location.search);
  const fromCart = params.get('origen') === 'carrito';

  let summary: CartSummary;
  let concept = '';
  try {
    if (fromCart) {
      summary = await cartSummary();
      concept = 'Presupuesto confirmado por el atelier';
    } else {
      const catalog = await loadCatalog();
      const p = catalog.get(params.get('p') ?? '');
      const color = params.get('c') ?? '';
      const size = params.get('s') ?? '';
      const qty = Math.max(1, Math.min(10, Number(params.get('q')) || 1));
      if (!p || !isVariantAvailable(p, color, size)) throw new Error('invalid');
      summary = summarize([{ productId: p.id, color, size, qty }], catalog);
      concept = `Link de pago de la pieza ${esc(p.sku)}`;
      root.querySelector<HTMLAnchorElement>('[data-pay-cancel]')!.href = p.url;
    }
  } catch {
    body.innerHTML = loadErrorHtml();
    return;
  }
  if (!summary.items.length) {
    body.innerHTML = emptyCartHtml();
    return;
  }

  const dep = storeConfig.pricing.depositPercent;
  const amount = depositAmount(summary.total, dep);
  body.innerHTML = `<p class="paysim__concept">${concept}</p>${compactItemsHtml(summary)}
    <p class="paysim__amount">${dep != null ? `Anticipo (${dep} %)` : 'Importe a pagar'}: <strong>${formatPrice(amount)}</strong></p>
    ${dep != null ? `<p class="small muted">Total estimado ${formatPrice(summary.total)} · saldo de ${formatPrice(summary.total - amount)} a la entrega.</p>` : ''}`;
  actions.hidden = false;

  root.querySelector('[data-pay-approve]')!.addEventListener('click', (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = 'Procesando…';
    setTimeout(() => {
      const ref = `DEMO-${Date.now().toString(36).toUpperCase()}`;
      if (fromCart) cart.clear();
      location.href = url(`/gracias/?tipo=pago&ref=${ref}`);
    }, 900);
  });
  root.querySelector('[data-pay-reject]')!.addEventListener('click', () => {
    toast('Pago rechazado (simulación). Puedes intentarlo de nuevo o volver a la tienda.', 'error');
  });
}
