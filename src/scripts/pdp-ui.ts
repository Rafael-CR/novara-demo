/** Detalle de producto: galería, variantes, validación, carrito, compra directa, compartir y WhatsApp. */
import { cart, currentPackage, packageStore, toast, openDialog, copyText } from './runtime';
import { sendWhatsApp } from './whatsapp-flow';
import { isVariantAvailable, isColorAvailable, paymentLinkFor } from '../lib/availability';
import { buildInquiryMessage } from '../lib/whatsapp';
import { formatPrice, variantPrice, isOnSale, discountPercent } from '../lib/price';
import { storeConfig } from '../config/store.config';
import { IS_DEMO } from '../config/env';
import { url } from '../lib/url';
import type { ProductLite } from '../lib/types';

const root = document.querySelector<HTMLElement>('[data-pdp]');
if (root) init(root);

function init(root: HTMLElement) {
  const p = JSON.parse(document.getElementById('pdp-data')!.textContent!) as ProductLite & { hasPaymentLink: boolean };
  const form = root.querySelector<HTMLFormElement>('[data-pdp-form]')!;
  const qtyInput = form.querySelector<HTMLInputElement>('input[name="qty"]')!;
  const stock = form.querySelector<HTMLElement>('[data-stock]')!;
  const addBtn = form.querySelector<HTMLButtonElement>('[data-add-to-cart]')!;
  const buyBtn = form.querySelector<HTMLButtonElement>('[data-buy-now]')!;
  const MAX = storeConfig.cart.maxQtyPerLine;
  const L = storeConfig.labels;
  const priceBox = root.querySelector<HTMLElement>('[data-pdp-price]');
  const isFrom = storeConfig.pricing.mode === 'from';

  /** Muestra el precio de la tela/color seleccionado. */
  const renderPrice = (color: string) => {
    if (!priceBox || !color) return;
    const { regular, current } = variantPrice(p, color);
    const sale = isOnSale(p);
    priceBox.innerHTML = `<p class="price price--lg" data-price>${isFrom ? '<span class="price__prefix">Desde</span>' : ''}${
      sale
        ? `<span class="visually-hidden">Precio de oferta:</span><span class="price__now price__now--sale">${formatPrice(current)}</span><span class="visually-hidden">Precio anterior:</span><s class="price__old">${formatPrice(regular)}</s><span class="price__off">-${discountPercent(p)}%</span>`
        : `<span class="price__now">${formatPrice(current)}</span>`
    }</p>`;
  };

  const selected = () => ({
    color: (form.querySelector<HTMLInputElement>('input[name="color"]:checked')?.value ?? '') as string,
    size: (form.querySelector<HTMLInputElement>('input[name="size"]:checked')?.value ?? '') as string,
    qty: Math.max(1, Math.min(MAX, Math.floor(Number(qtyInput.value)) || 1)),
  });
  const colorName = (id: string) => p.colors.find((c) => c.id === id)?.name ?? id;

  // ---------- Estado de variantes ----------
  const showError = (key: 'color' | 'size', show: boolean) => {
    const el = form.querySelector<HTMLElement>(`[data-error="${key}"]`)!;
    el.hidden = !show;
    form.querySelector(`[data-${key}-group]`)?.classList.toggle('has-error', show);
  };

  const update = () => {
    const { color, size } = selected();
    form.querySelector<HTMLElement>('[data-color-label]')!.textContent = color ? colorName(color) : '';
    form.querySelector<HTMLElement>('[data-size-label]')!.textContent = size;
    // Tallas no disponibles para el color elegido
    form.querySelectorAll<HTMLElement>('[data-size]').forEach((el) => {
      const ok = color ? isVariantAvailable(p, color, el.dataset.size!) : p.colors.some((c) => isVariantAvailable(p, c.id, el.dataset.size!));
      el.classList.toggle('is-unavailable', !ok);
      const input = el.querySelector('input')!;
      if (ok) input.removeAttribute('aria-describedby');
      else input.setAttribute('aria-describedby', 'stock-unavailable');
      el.title = ok ? '' : 'No disponible en este color';
    });
    form.querySelectorAll<HTMLInputElement>('input[name="color"]').forEach((i) => {
      i.closest('label')!.classList.toggle('is-unavailable', !isColorAvailable(p, i.value));
    });

    let state: 'ok' | 'variant-out' | 'pending' | 'soldout' = 'pending';
    const allOut = !p.colors.some((c) => isColorAvailable(p, c.id));
    if (allOut) state = 'soldout';
    else if (color && size) state = isVariantAvailable(p, color, size) ? 'ok' : 'variant-out';

    stock.className = `pdp__stock pdp__stock--${state}`;
    stock.id = state === 'variant-out' ? 'stock-unavailable' : '';
    stock.textContent =
      state === 'soldout'
        ? 'Producto agotado. Escríbenos por WhatsApp para saber cuándo vuelve.'
        : state === 'variant-out'
          ? `Variante no disponible: ${colorName(color)} · ${L.size.toLowerCase()} ${size}. Elige otra opción.`
          : state === 'ok'
            ? (storeConfig.leadTime ?? 'Disponible')
            : '';
    const blocked = state === 'soldout' || state === 'variant-out';
    addBtn.setAttribute('aria-disabled', String(blocked));
    buyBtn.setAttribute('aria-disabled', String(blocked));
    addBtn.querySelector('[data-add-label]')!.textContent = state === 'soldout' ? 'Agotado' : L.addToCart;
    renderPrice(color);
    // Galería según color
    gallery.filterByColor(color);
  };

  /** Valida variantes; devuelve la selección o null mostrando los mensajes correspondientes. */
  const validate = () => {
    const s = selected();
    showError('color', !s.color);
    showError('size', !s.size);
    if (!s.color || !s.size) {
      toast(!s.color ? `Selecciona ${L.color.toLowerCase()}` : `Selecciona ${L.size.toLowerCase()}`, 'error');
      form.querySelector<HTMLInputElement>(!s.color ? 'input[name="color"]' : 'input[name="size"]')?.focus();
      return null;
    }
    if (!p.colors.some((c) => isColorAvailable(p, c.id))) {
      toast('Este producto está agotado', 'error');
      return null;
    }
    if (!isVariantAvailable(p, s.color, s.size)) {
      toast('Variante no disponible. Elige otra opción.', 'error');
      return null;
    }
    qtyInput.value = String(s.qty);
    return s;
  };

  // ---------- Eventos ----------
  form.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'color') showError('color', false);
    if (t.name === 'size') showError('size', false);
    update();
  });
  form.querySelectorAll<HTMLButtonElement>('[data-qty-step]').forEach((b) =>
    b.addEventListener('click', () => {
      const n = (Number(qtyInput.value) || 1) + Number(b.dataset.qtyStep);
      qtyInput.value = String(Math.max(1, Math.min(MAX, n)));
    }),
  );
  qtyInput.addEventListener('change', () => {
    const n = Math.floor(Number(qtyInput.value));
    qtyInput.value = String(Number.isFinite(n) ? Math.max(1, Math.min(MAX, n)) : 1);
    if (n > MAX) toast(`Puedes agregar hasta ${MAX} piezas por variante`, 'info');
  });

  const addToCart = () => {
    const s = validate();
    if (!s) return false;
    cart.add({ productId: p.id, color: s.color, size: s.size, qty: s.qty });
    toast(`Agregado a ${L.cart.toLowerCase()}: ${p.name} (${colorName(s.color)}, ${s.size})`, 'success');
    document.dispatchEvent(new CustomEvent('cart:added'));
    return true;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    addToCart();
  });
  root.ownerDocument.querySelector('[data-sticky-add]')?.addEventListener('click', () => {
    if (!selected().size || !selected().color) {
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    addToCart();
  });

  buyBtn.addEventListener('click', () => {
    const s = validate();
    if (!s) return;
    const link = paymentLinkFor(p, s.color, s.size);
    if (currentPackage() === 2 && link) {
      if (IS_DEMO) {
        const q = new URLSearchParams({ p: p.id, c: s.color, s: s.size, q: String(s.qty) });
        window.location.href = url(`/pago-simulado/?${q}`);
      } else {
        // Link de pago externo (Mercado Pago / Stripe). El vendedor confirma el pago en su panel.
        window.location.href = link;
      }
      return;
    }
    cart.add({ productId: p.id, color: s.color, size: s.size, qty: s.qty });
    window.location.href = url('/pedido/');
  });

  // Etiqueta del botón según el paquete
  const setBuyLabel = () => {
    const pkg = currentPackage();
    const dep = storeConfig.pricing.depositPercent;
    buyBtn.textContent = pkg === 2 && p.hasPaymentLink ? `${L.buyNowPayment}${dep != null ? ` (${dep} %)` : ''}` : L.buyNow;
  };
  setBuyLabel();
  packageStore.subscribe(setBuyLabel);

  form.querySelector('[data-share]')?.addEventListener('click', async () => {
    const shareUrl = location.origin + p.url;
    const data = { title: `${p.name} | ${storeConfig.brand.name}`, text: `Mira ${p.name} en ${storeConfig.brand.name}`, url: shareUrl };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* cancelado por el usuario */
      }
    } else {
      const ok = await copyText(shareUrl);
      toast(ok ? 'Enlace del producto copiado' : 'No se pudo copiar el enlace', ok ? 'success' : 'error');
    }
  });

  form.querySelector('[data-ask-whatsapp]')?.addEventListener('click', () => {
    const s = selected();
    const text = buildInquiryMessage({ name: p.name, sku: p.sku, url: location.origin + p.url }, s.color ? colorName(s.color) : undefined, s.size || undefined, {
      color: L.color,
      size: L.size,
    });
    sendWhatsApp(text, { title: 'Consulta por WhatsApp (simulación)' });
  });

  // Barra fija en móvil cuando los botones principales salen de la vista
  const sticky = document.querySelector<HTMLElement>('[data-pdp-sticky]');
  if (sticky && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      sticky.hidden = entry!.isIntersecting || entry!.boundingClientRect.top > 0;
    }).observe(addBtn);
  }

  // ---------- Galería ----------
  const gallery = setupGallery(root);
  update();
}

function setupGallery(root: HTMLElement) {
  const slides = [...root.querySelectorAll<HTMLElement>('[data-slide]')];
  const thumbs = [...root.querySelectorAll<HTMLElement>('[data-thumb-item]')];
  const counter = root.querySelector<HTMLElement>('[data-gallery-counter]')!;
  const zoomDialog = document.getElementById('zoom') as HTMLDialogElement;
  const zoomImg = zoomDialog.querySelector<HTMLImageElement>('[data-zoom-img]')!;
  let visible = slides.map((_, i) => i);
  let current = slides.findIndex((s) => !s.hidden);

  const show = (idx: number) => {
    current = idx;
    slides.forEach((s, i) => {
      s.hidden = i !== idx;
      s.classList.toggle('is-active', i === idx);
    });
    root.querySelectorAll<HTMLButtonElement>('[data-thumb]').forEach((b) =>
      Number(b.dataset.thumb) === idx ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'),
    );
    const pos = visible.indexOf(idx);
    counter.textContent = `Imagen ${pos + 1} de ${visible.length}`;
    if (zoomDialog.open) setZoom();
  };
  const step = (dir: number) => {
    const pos = visible.indexOf(current);
    show(visible[(pos + dir + visible.length) % visible.length]!);
  };
  const setZoom = () => {
    const btn = slides[current]!.querySelector<HTMLElement>('[data-zoom]')!;
    zoomImg.src = btn.dataset.zoom!;
    zoomImg.alt = btn.dataset.zoomAlt!;
  };

  root.querySelector('[data-gallery-prev]')?.addEventListener('click', () => step(-1));
  root.querySelector('[data-gallery-next]')?.addEventListener('click', () => step(1));
  root.querySelectorAll<HTMLButtonElement>('[data-thumb]').forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.thumb))));
  root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach((b) =>
    b.addEventListener('click', () => {
      setZoom();
      openDialog('zoom');
    }),
  );
  zoomDialog.querySelector('[data-zoom-prev]')?.addEventListener('click', () => step(-1));
  zoomDialog.querySelector('[data-zoom-next]')?.addEventListener('click', () => step(1));
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  };
  root.querySelector('[data-gallery]')?.addEventListener('keydown', keys as EventListener);
  zoomDialog.addEventListener('keydown', keys);

  // Deslizar en móvil
  const main = root.querySelector<HTMLElement>('.gallery__main')!;
  let x0: number | null = null;
  main.addEventListener('touchstart', (e) => (x0 = e.touches[0]!.clientX), { passive: true });
  main.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0]!.clientX - x0;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    x0 = null;
  });

  return {
    filterByColor(color: string) {
      visible = slides.map((s, i) => (!s.dataset.color || !color || s.dataset.color === color ? i : -1)).filter((i) => i >= 0);
      thumbs.forEach((t) => (t.hidden = !!t.dataset.color && !!color && t.dataset.color !== color));
      if (!visible.includes(current)) show(visible[0] ?? 0);
      else show(current);
    },
  };
}
