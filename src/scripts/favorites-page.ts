/** Página de favoritos. */
import { favStore, loadCatalog, esc } from './runtime';
import { loadErrorHtml } from './cart-view';
import { formatPrice, isOnSale, fromPrice } from '../lib/price';
import { storeConfig } from '../config/store.config';
import { isSoldOut } from '../lib/availability';
import { iconSvg } from '../lib/icons';
import { url } from '../lib/url';

const root = document.querySelector<HTMLElement>('[data-favorites-page]');
if (root) {
  const render = async () => {
    const ids = favStore.get();
    if (!ids.length) {
      root.innerHTML = `<div class="empty-state">${iconSvg('heart', 48)}<p class="empty-state__title">Tu lista de favoritos está vacía</p><p>Toca el corazón en cualquier prenda para guardarla aquí.</p><a class="btn btn--primary" href="${url('/catalogo/')}">Explorar catálogo</a></div>`;
      return;
    }
    try {
      const catalog = await loadCatalog();
      const products = ids.map((id) => catalog.get(id)).filter((p) => p !== undefined);
      if (!products.length) {
        favStore.set([]);
        return;
      }
      root.innerHTML = `<p class="listing__count">${products.length} ${products.length === 1 ? `${storeConfig.labels.item} guardada` : `${storeConfig.labels.items} guardadas`}</p>
      <ul class="product-grid product-grid--grid" role="list">${products
        .map((p) => {
          const out = isSoldOut(p);
          return `<li><article class="card${out ? ' is-soldout' : ''}">
          <div class="card__media">
            <a href="${p.url}" class="card__img-link" tabindex="-1" aria-hidden="true"><img class="card__img" src="${p.image}" alt="${esc(p.imageAlt)}" loading="lazy" width="480" height="600"></a>
            <ul class="card__badges" role="list">${out ? '<li class="tag tag--soldout">Agotado</li>' : isOnSale(p) ? '<li class="tag tag--sale">Oferta</li>' : ''}</ul>
            <button type="button" class="card__fav icon-btn" data-fav-toggle="${p.id}" data-fav-name="${esc(p.name)}" aria-pressed="true" aria-label="Quitar ${esc(p.name)} de favoritos"><span data-fav-icon>${iconSvg('heart-fill', 20)}</span></button>
            ${out ? '' : `<button type="button" class="card__add icon-btn" data-quick-add="${p.id}" aria-label="${esc(`${storeConfig.labels.addToCart}: ${p.name}`)}" title="${esc(storeConfig.labels.addToCart)}">${iconSvg('bag', 19)}<span class="card__add-plus" aria-hidden="true">+</span></button>`}
          </div>
          <div class="card__body">
            <p class="card__cat">${esc(p.categoryName)}</p>
            <h2 class="card__title"><a href="${p.url}">${esc(p.name)}</a></h2>
            <p class="price">${storeConfig.pricing.mode === 'from' ? '<span class="price__prefix">Desde</span>' : ''}<span class="price__now${isOnSale(p) ? ' price__now--sale' : ''}">${formatPrice(fromPrice(p).current)}</span>${isOnSale(p) ? `<s class="price__old">${formatPrice(fromPrice(p).regular)}</s>` : ''}</p>
          </div>
        </article></li>`;
        })
        .join('')}</ul>`;
    } catch {
      root.innerHTML = loadErrorHtml();
    }
  };
  favStore.subscribe(render);
  render();
}
