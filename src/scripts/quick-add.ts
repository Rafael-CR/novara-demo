/**
 * "Agregar rápido" desde las tarjetas de producto ([data-quick-add="<id>"]).
 * Si la pieza tiene una sola combinación disponible se agrega directo; si no, se abre
 * el panel #quick-add para elegir color/tela y talla/medidas.
 */
import { cart, loadCatalog, toast, openDialog, closeDialog, esc } from './runtime';
import { isVariantAvailable, isColorAvailable, isSoldOut } from '../lib/availability';
import { formatPrice, variantPrice, isOnSale } from '../lib/price';
import { storeConfig } from '../config/store.config';
import type { ProductLite } from '../lib/types';

const L = storeConfig.labels;
const fromMode = storeConfig.pricing.mode === 'from';

function add(p: ProductLite, color: string, size: string) {
  cart.add({ productId: p.id, color, size, qty: 1 });
  const colorName = p.colors.find((c) => c.id === color)?.name ?? color;
  toast(`Agregado a ${L.cart.toLowerCase()}: ${p.name} (${colorName}, ${size})`, 'success');
  document.dispatchEvent(new CustomEvent('cart:added'));
}

function priceHtml(p: ProductLite, color: string): string {
  const { regular, current } = variantPrice(p, color);
  const sale = isOnSale(p);
  return `${fromMode ? '<span class="price__prefix">Desde</span>' : ''}<span class="price__now${sale ? ' price__now--sale' : ''}">${formatPrice(current)}</span>${sale ? `<s class="price__old">${formatPrice(regular)}</s>` : ''}`;
}

function open(p: ProductLite) {
  const dialog = document.getElementById('quick-add') as HTMLDialogElement | null;
  const form = dialog?.querySelector<HTMLFormElement>('[data-quick-add-form]');
  if (!dialog || !form) return;
  const color0 = p.colors.find((c) => isColorAvailable(p, c.id))?.id ?? p.colors[0]!.id;
  const colorLabel = (id: string) => esc(p.colors.find((c) => c.id === id)?.name ?? '');

  form.innerHTML = `
    <div class="quick-add__product">
      <img src="${p.image}" alt="" width="96" height="120" loading="lazy">
      <div>
        <p class="card__cat">${esc(p.categoryName)}</p>
        <p class="quick-add__name">${esc(p.name)}</p>
        <p class="price" data-qa-price>${priceHtml(p, color0)}</p>
      </div>
    </div>
    <fieldset class="opt-group">
      <legend class="opt-group__label">${L.color}: <strong data-qa-color-label>${colorLabel(color0)}</strong></legend>
      <div class="color-picker">${p.colors
        .map(
          (c) => `<label class="color-pick${isColorAvailable(p, c.id) ? '' : ' is-unavailable'}" title="${esc(c.name)}">
            <input type="radio" name="color" value="${c.id}"${c.id === color0 ? ' checked' : ''}>
            <span class="swatch swatch--xl" style="--swatch:${c.hex}"></span><span class="visually-hidden">${esc(c.name)}</span></label>`,
        )
        .join('')}</div>
    </fieldset>
    <fieldset class="opt-group" data-qa-size-group>
      <legend class="opt-group__label">${L.size}: <strong data-qa-size-label></strong></legend>
      <div class="size-picker">${p.sizes
        .map((s) => `<label class="size-pick" data-size="${esc(s)}"><input type="radio" name="size" value="${esc(s)}"><span>${esc(s)}</span></label>`)
        .join('')}</div>
      <p class="field__error" data-qa-error hidden>Selecciona ${L.size === 'Talla' ? 'una talla' : `una opción de ${L.size.toLowerCase()}`}.</p>
    </fieldset>
    <div class="quick-add__actions">
      <button type="submit" class="btn btn--primary btn--block">${L.addToCart}</button>
      <a class="btn btn--link btn--block" href="${p.url}">Ver detalle de la ${L.item}</a>
    </div>`;

  const sizeGroup = form.querySelector<HTMLElement>('[data-qa-size-group]')!;
  const error = form.querySelector<HTMLElement>('[data-qa-error]')!;
  const selected = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';

  /** Marca las medidas no disponibles en la tela elegida y quita una selección que ya no aplique. */
  const sync = () => {
    const color = selected('color');
    form.querySelector('[data-qa-price]')!.innerHTML = priceHtml(p, color);
    form.querySelector('[data-qa-color-label]')!.textContent = p.colors.find((c) => c.id === color)?.name ?? '';
    form.querySelectorAll<HTMLInputElement>('input[name="size"]').forEach((i) => {
      const ok = isVariantAvailable(p, color, i.value);
      i.disabled = !ok;
      i.closest('label')!.classList.toggle('is-unavailable', !ok);
      if (!ok && i.checked) i.checked = false;
    });
    form.querySelector('[data-qa-size-label]')!.textContent = selected('size');
  };
  form.onchange = () => {
    error.hidden = true;
    sizeGroup.classList.remove('has-error');
    sync();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const color = selected('color');
    const size = selected('size');
    if (!size) {
      error.hidden = false;
      sizeGroup.classList.add('has-error');
      return;
    }
    closeDialog(dialog);
    add(p, color, size);
  };
  sync();
  openDialog('quick-add');
}

export function setupQuickAdd() {
  document.addEventListener('click', async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-quick-add]');
    if (!btn) return;
    e.preventDefault();
    try {
      const p = (await loadCatalog()).get(btn.dataset.quickAdd!);
      if (!p) return;
      if (isSoldOut(p)) {
        toast('Esta pieza no está disponible por ahora', 'error');
        return;
      }
      const combos = p.colors.flatMap((c) => p.sizes.filter((s) => isVariantAvailable(p, c.id, s)).map((s) => [c.id, s] as const));
      if (combos.length === 1) add(p, combos[0]![0], combos[0]![1]);
      else open(p);
    } catch {
      toast('No se pudo cargar el catálogo. Intenta de nuevo.', 'error');
    }
  });
}
