/** Página del carrito de compras. */
import { cart, cartStore, cartSummary, toast, esc } from './runtime';
import { summaryHtml, missingNotice, unavailableNotice, emptyCartHtml, loadErrorHtml } from './cart-view';
import { formatPrice } from '../lib/price';
import { iconSvg } from '../lib/icons';
import { url } from '../lib/url';
import { storeConfig } from '../config/store.config';

const L = storeConfig.labels;

const root = document.querySelector<HTMLElement>('[data-cart-page]');
if (root) {
  const render = async () => {
    if (!cartStore.get().length) {
      root.innerHTML = emptyCartHtml();
      return;
    }
    try {
      const s = await cartSummary();
      if (!s.items.length) {
        root.innerHTML = missingNotice(s) + emptyCartHtml();
        return;
      }
      const max = storeConfig.cart.maxQtyPerLine;
      root.innerHTML = `
      <div class="cart-layout">
        <div class="cart-main">
          ${missingNotice(s)}${unavailableNotice(s)}
          <table class="cart-table">
            <caption class="visually-hidden">Piezas en tu selección</caption>
            <thead><tr><th scope="col">Pieza</th><th scope="col">Precio</th><th scope="col">Cantidad</th><th scope="col">Subtotal</th><th scope="col"><span class="visually-hidden">Acciones</span></th></tr></thead>
            <tbody>
            ${s.items
              .map(
                (i) => `<tr>
                <td data-label="Pieza">
                  <div class="cart-prod">
                    <a href="${i.product.url}"><img src="${i.product.image}" alt="" width="88" height="110" loading="lazy"></a>
                    <div>
                      <a href="${i.product.url}" class="cart-prod__name">${esc(i.product.name)}</a>
                      <p class="cart-prod__meta">Código: ${esc(i.product.sku)}</p>
                      <p class="cart-prod__meta">${L.color}: ${esc(i.colorName)} · ${L.size}: ${esc(i.line.size)}</p>
                      ${i.available ? '' : '<p class="mini-line__warn">No disponible según el catálogo</p>'}
                    </div>
                  </div>
                </td>
                <td data-label="Precio">${formatPrice(i.unitPrice)}${i.unitPrice < i.regularPrice ? `<br><s class="price__old">${formatPrice(i.regularPrice)}</s>` : ''}</td>
                <td data-label="Cantidad">
                  <div class="qty" role="group" aria-label="Cantidad de ${esc(i.product.name)}">
                    <button type="button" class="qty__btn" data-qty-dec="${i.id}" aria-label="Disminuir cantidad">${iconSvg('minus', 16)}</button>
                    <span class="qty__val">${i.line.qty}</span>
                    <button type="button" class="qty__btn" data-qty-inc="${i.id}" aria-label="Aumentar cantidad" ${i.line.qty >= max ? 'disabled' : ''}>${iconSvg('plus', 16)}</button>
                  </div>
                </td>
                <td data-label="Subtotal"><strong>${formatPrice(i.subtotal)}</strong></td>
                <td><button type="button" class="icon-btn" data-remove-line="${i.id}" aria-label="Eliminar ${esc(i.product.name)}">${iconSvg('trash', 20)}</button></td>
              </tr>`,
              )
              .join('')}
            </tbody>
          </table>
          <div class="cart-actions">
            <a href="${url('/catalogo/')}" class="btn btn--outline">${iconSvg('chevron-left', 18)} Continuar comprando</a>
            <button type="button" class="btn btn--link" data-clear-cart>Vaciar selección</button>
          </div>
        </div>
        <aside class="summary-card" aria-labelledby="cart-sum-title">
          <h2 id="cart-sum-title" class="summary-card__title">Resumen</h2>
          ${summaryHtml(s)}
          <a href="${url('/pedido/')}" class="btn btn--primary btn--block">Continuar con la solicitud</a>
        </aside>
      </div>`;
    } catch {
      root.innerHTML = loadErrorHtml();
    }
  };

  root.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-clear-cart]')) {
      if (confirm('¿Quieres vaciar tu selección?')) {
        cart.clear();
        toast('Selección vaciada');
      }
    }
  });
  cartStore.subscribe(render);
  render();
}
