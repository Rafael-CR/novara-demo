/**
 * Comportamiento global (todas las páginas): encabezado, menú móvil, buscador,
 * contadores, carrito rápido, favoritos, botón de WhatsApp, selector de paquete y diálogos.
 */
import { cart, cartStore, favStore, toggleFavorite, packageStore, cartSummary, toast, openDialog, closeDialog, esc } from './runtime';
import { sendWhatsApp } from './whatsapp-flow';
import { setupQuickAdd } from './quick-add';
import { formatPrice } from '../lib/price';
import { iconSvg } from '../lib/icons';
import { url } from '../lib/url';
import { storeConfig } from '../config/store.config';

const L = storeConfig.labels;

// ---------- Diálogos ----------
function setupDialogs() {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const opener = target.closest<HTMLElement>('[data-open-dialog]');
    if (opener) {
      e.preventDefault();
      openDialog(opener.dataset.openDialog!);
      return;
    }
    const closer = target.closest<HTMLElement>('[data-close-dialog]');
    if (closer) closeDialog(closer.closest('dialog'));
    // Clic sobre el fondo (backdrop) cierra el diálogo.
    if (target instanceof HTMLDialogElement && target.open) {
      const r = target.getBoundingClientRect();
      const ev = e as MouseEvent;
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) target.close();
    }
  });
  document.querySelectorAll('dialog').forEach((d) =>
    d.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('has-dialog');
    }),
  );
}

// ---------- Contadores ----------
function renderBadges() {
  const count = cart.count();
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
    el.hidden = count === 0;
  });
  document.querySelectorAll<HTMLElement>('[data-cart-label]').forEach((el) => {
    el.setAttribute('aria-label', `${L.cart}, ${count} ${count === 1 ? L.item : L.items}`);
  });
  const favs = favStore.get().length;
  document.querySelectorAll<HTMLElement>('[data-fav-count]').forEach((el) => {
    el.textContent = String(favs);
    el.hidden = favs === 0;
  });
}

// ---------- Favoritos ----------
function renderFavButtons() {
  const favs = new Set(favStore.get());
  document.querySelectorAll<HTMLButtonElement>('[data-fav-toggle]').forEach((btn) => {
    const on = favs.has(btn.dataset.favToggle!);
    btn.setAttribute('aria-pressed', String(on));
    const name = btn.dataset.favName ?? 'producto';
    btn.setAttribute('aria-label', on ? `Quitar ${name} de favoritos` : `Agregar ${name} a favoritos`);
    const icon = btn.querySelector('[data-fav-icon]');
    if (icon) icon.innerHTML = iconSvg(on ? 'heart-fill' : 'heart', btn.dataset.favSize ? Number(btn.dataset.favSize) : 20);
    const label = btn.querySelector('[data-fav-text]');
    if (label) label.textContent = on ? 'En favoritos' : 'Agregar a favoritos';
  });
}

function setupFavorites() {
  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-fav-toggle]');
    if (!btn) return;
    e.preventDefault();
    const added = toggleFavorite(btn.dataset.favToggle!);
    toast(added ? 'Agregado a favoritos' : 'Eliminado de favoritos', added ? 'success' : 'info', added ? { label: 'Ver favoritos', href: url('/favoritos/') } : undefined);
  });
  favStore.subscribe(() => {
    renderFavButtons();
    renderBadges();
  });
  renderFavButtons();
}

// ---------- Carrito rápido ----------
async function renderMiniCart() {
  const body = document.querySelector<HTMLElement>('[data-minicart-body]');
  const foot = document.querySelector<HTMLElement>('[data-minicart-foot]');
  if (!body || !foot) return;
  if (cartStore.get().length === 0) {
    body.innerHTML = `<div class="empty-state empty-state--compact">${iconSvg('bag', 40)}<p class="empty-state__title">${L.cart} está vacía</p><p>Explora el catálogo y agrega las piezas que te gusten.</p><a class="btn btn--primary" href="${url('/catalogo/')}">Ir al catálogo</a></div>`;
    foot.hidden = true;
    return;
  }
  try {
    const s = await cartSummary();
    body.innerHTML = `<ul class="mini-lines" role="list">${s.items
      .map(
        (i) => `<li class="mini-line">
        <a href="${i.product.url}" class="mini-line__img"><img src="${i.product.image}" alt="" width="72" height="90" loading="lazy" decoding="async"></a>
        <div class="mini-line__info">
          <a href="${i.product.url}" class="mini-line__name">${esc(i.product.name)}</a>
          <p class="mini-line__meta">${esc(i.colorName)} · ${esc(i.line.size)}</p>
          ${i.available ? '' : '<p class="mini-line__warn">Variante no disponible actualmente</p>'}
          <div class="mini-line__row">
            <div class="qty qty--sm" role="group" aria-label="Cantidad de ${esc(i.product.name)}">
              <button type="button" class="qty__btn" data-qty-dec="${i.id}" aria-label="Disminuir cantidad">${iconSvg('minus', 16)}</button>
              <span class="qty__val" aria-live="polite">${i.line.qty}</span>
              <button type="button" class="qty__btn" data-qty-inc="${i.id}" aria-label="Aumentar cantidad" ${i.line.qty >= storeConfig.cart.maxQtyPerLine ? 'disabled' : ''}>${iconSvg('plus', 16)}</button>
            </div>
            <span class="mini-line__price">${formatPrice(i.subtotal)}</span>
          </div>
        </div>
        <button type="button" class="icon-btn mini-line__remove" data-remove-line="${i.id}" aria-label="Eliminar ${esc(i.product.name)}">${iconSvg('trash', 18)}</button>
      </li>`,
      )
      .join('')}</ul>`;
    foot.hidden = false;
    foot.querySelector('[data-minicart-count]')!.textContent = `${s.count} ${s.count === 1 ? L.item : L.items}`;
    foot.querySelector('[data-minicart-total]')!.textContent = formatPrice(s.total);
  } catch {
    body.innerHTML = `<div class="empty-state empty-state--compact">${iconSvg('alert', 32)}<p class="empty-state__title">No pudimos cargar tu selección</p><p>Revisa tu conexión e inténtalo de nuevo.</p><button type="button" class="btn btn--outline" data-retry-minicart>Reintentar</button></div>`;
    foot.hidden = true;
  }
}

/** Delegación de eventos para controles de cantidad en cualquier vista del carrito. */
function setupCartControls() {
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const inc = t.closest<HTMLElement>('[data-qty-inc]');
    const dec = t.closest<HTMLElement>('[data-qty-dec]');
    const rm = t.closest<HTMLElement>('[data-remove-line]');
    if (t.closest('[data-retry-minicart]')) renderMiniCart();
    if (inc || dec) {
      const id = (inc ?? dec)!.dataset[inc ? 'qtyInc' : 'qtyDec']!;
      const line = cartStore.get().find((l) => `${l.productId}::${l.color}::${l.size}` === id);
      if (!line) return;
      if (dec && line.qty === 1) {
        cart.remove(id);
        toast('Pieza eliminada de tu selección');
      } else cart.setQty(id, line.qty + (inc ? 1 : -1));
    }
    if (rm) {
      cart.remove(rm.dataset.removeLine!);
      toast('Pieza eliminada de tu selección');
    }
  });
}

// ---------- Encabezado ----------
function setupHeader() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  // Buscador desplegable
  const toggle = document.querySelector<HTMLButtonElement>('[data-search-toggle]');
  const panel = document.getElementById('search-panel');
  if (toggle && panel) {
    const setOpen = (open: boolean) => {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) panel.querySelector('input')?.focus();
    };
    toggle.addEventListener('click', () => setOpen(panel.hasAttribute('hidden')));
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.focus();
      }
    });
  }
  // Validación del buscador: no enviar vacío
  document.querySelectorAll<HTMLFormElement>('form[data-search-form]').forEach((form) =>
    form.addEventListener('submit', (e) => {
      const input = form.querySelector('input[name="q"]') as HTMLInputElement;
      input.value = input.value.trim().slice(0, 80);
      if (!input.value) {
        e.preventDefault();
        input.focus();
      }
    }),
  );
  // Submenú de categorías (escritorio)
  document.querySelectorAll<HTMLElement>('[data-submenu]').forEach((wrap) => {
    const btn = wrap.querySelector<HTMLButtonElement>('button')!;
    const set = (open: boolean) => {
      btn.setAttribute('aria-expanded', String(open));
      wrap.classList.toggle('is-open', open);
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    wrap.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        set(false);
        btn.focus();
      }
    });
    wrap.addEventListener('focusout', (e) => {
      if (!wrap.contains(e.relatedTarget as Node)) set(false);
    });
    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target as Node)) set(false);
    });
  });
}

// ---------- Barra de anuncios ----------
function setupAnnouncements() {
  const items = document.querySelectorAll<HTMLElement>('[data-announcement]');
  if (items.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let i = 0;
  let paused = false;
  const bar = items[0]!.parentElement!;
  bar.addEventListener('mouseenter', () => (paused = true));
  bar.addEventListener('mouseleave', () => (paused = false));
  setInterval(() => {
    if (paused || document.hidden) return;
    items[i]!.classList.remove('is-active');
    i = (i + 1) % items.length;
    items[i]!.classList.add('is-active');
  }, 4500);
}

// ---------- Selector de paquete (solo demo) ----------
function setupPackageSwitcher() {
  const apply = () => {
    const pkg = packageStore.get();
    document.documentElement.dataset.package = String(pkg);
    document.querySelectorAll<HTMLInputElement>('input[name="demo-package"]').forEach((r) => (r.checked = Number(r.value) === pkg));
  };
  document.addEventListener('change', (e) => {
    const r = e.target as HTMLInputElement;
    if (r.name !== 'demo-package') return;
    packageStore.set(Number(r.value) === 2 ? 2 : 1);
    toast(Number(r.value) === 2 ? 'Paquete 2 activo: tienda con links de pago' : 'Paquete 1 activo: pedidos por WhatsApp', 'success');
  });
  packageStore.subscribe(apply);
  apply();
}

// ---------- Botón flotante de WhatsApp ----------
function setupWhatsAppFab() {
  document.querySelectorAll<HTMLElement>('[data-wa-contact]').forEach((el) =>
    el.addEventListener('click', (e) => {
      // En producción el enlace wa.me funciona por sí solo; en la demo se simula.
      if (el.dataset.waContact !== 'demo') return;
      e.preventDefault();
      sendWhatsApp(`Hola, me gustaría recibir información y agendar una cita en ${storeConfig.brand.legalName}.`, {
        title: 'Contacto por WhatsApp (simulación)',
      });
    }),
  );
}

function init() {
  setupDialogs();
  setupHeader();
  setupAnnouncements();
  setupFavorites();
  setupQuickAdd();
  setupCartControls();
  setupPackageSwitcher();
  setupWhatsAppFab();
  renderBadges();
  cartStore.subscribe(() => {
    renderBadges();
    renderMiniCart();
  });
  document.getElementById('minicart')?.addEventListener('dialog:open', () => renderMiniCart());
  // Abrir el carrito rápido al agregar un producto
  document.addEventListener('cart:added', () => openDialog('minicart'));
}

init();
