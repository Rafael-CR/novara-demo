/**
 * Estado del navegador compartido por todas las páginas: carrito, favoritos, paquete
 * comercial (demo), catálogo ligero y utilidades de interfaz (toasts, diálogos).
 */
import { createStore } from '../lib/store';
import { sanitizeLines, addLine, setQty, removeLine, summarize, type CartSummary } from '../lib/cart';
import { storeConfig, type PackageId } from '../config/store.config';
import { IS_DEMO } from '../config/env';
import { url } from '../lib/url';
import { iconSvg } from '../lib/icons';
import type { CartLine, ProductLite } from '../lib/types';

const MAX = storeConfig.cart.maxQtyPerLine;

// ---------- Carrito ----------
export const cartStore = createStore<CartLine[]>('cart', [], (raw) => sanitizeLines(raw, MAX));

export const cart = {
  add(line: CartLine) {
    cartStore.update((l) => addLine(l, line, MAX));
  },
  setQty(id: string, qty: number) {
    cartStore.update((l) => setQty(l, id, qty, MAX));
  },
  remove(id: string) {
    cartStore.update((l) => removeLine(l, id));
  },
  clear() {
    cartStore.set([]);
  },
  count: () => cartStore.get().reduce((n, l) => n + l.qty, 0),
};

// ---------- Favoritos ----------
export const favStore = createStore<string[]>('favorites', [], (raw) =>
  Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string'))] : [],
);

export function toggleFavorite(id: string): boolean {
  const has = favStore.get().includes(id);
  favStore.set(has ? favStore.get().filter((x) => x !== id) : [...favStore.get(), id]);
  return !has;
}

// ---------- Paquete comercial ----------
/** Paquete que la demo muestra por defecto al entrar. */
export const DEMO_DEFAULT_PACKAGE: PackageId = 1;
export const packageStore = createStore<PackageId>('package', IS_DEMO ? DEMO_DEFAULT_PACKAGE : storeConfig.package, (raw) =>
  raw === 1 || raw === 2 ? raw : DEMO_DEFAULT_PACKAGE,
);

/** Paquete vigente: en producción siempre el configurado; en la demo el elegido por el visitante. */
export function currentPackage(): PackageId {
  return IS_DEMO ? packageStore.get() : storeConfig.package;
}

// ---------- Catálogo ----------
let catalogPromise: Promise<Map<string, ProductLite>> | null = null;

export function loadCatalog(): Promise<Map<string, ProductLite>> {
  if (!catalogPromise) {
    const inline = document.getElementById('catalog-data');
    if (inline?.textContent) {
      const list = JSON.parse(inline.textContent) as ProductLite[];
      catalogPromise = Promise.resolve(new Map(list.map((p) => [p.id, p])));
    } else {
      catalogPromise = fetch(url('/catalog.json'))
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json() as Promise<ProductLite[]>;
        })
        .then((list) => new Map(list.map((p) => [p.id, p])))
        .catch((e) => {
          catalogPromise = null; // permitir reintento
          throw e;
        });
    }
  }
  return catalogPromise;
}

export async function cartSummary(): Promise<CartSummary> {
  return summarize(cartStore.get(), await loadCatalog());
}

// ---------- Interfaz ----------
export function toast(message: string, kind: 'info' | 'success' | 'error' = 'info', action?: { label: string; href: string }) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast toast--${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  const icon = kind === 'success' ? 'check' : kind === 'error' ? 'alert' : 'info';
  el.innerHTML = `${iconSvg(icon, 18)}<span></span>`;
  el.querySelector('span')!.textContent = message;
  if (action) {
    const a = document.createElement('a');
    a.href = action.href;
    a.className = 'toast__action';
    a.textContent = action.label;
    el.append(a);
  }
  region.append(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  setTimeout(() => {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 300);
  }, 3800);
}

export function openDialog(id: string) {
  const d = document.getElementById(id) as HTMLDialogElement | null;
  if (d && !d.open) {
    d.showModal();
    document.documentElement.classList.add('has-dialog');
    d.dispatchEvent(new CustomEvent('dialog:open'));
  }
  return d;
}

export function closeDialog(d: HTMLDialogElement | null) {
  if (d?.open) d.close();
}

/** Escapa texto para insertarlo en plantillas HTML. */
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
