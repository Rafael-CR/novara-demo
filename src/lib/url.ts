/**
 * Construye rutas internas respetando la subruta de publicación.
 * GitHub Pages (project site): BASE_URL = "/novara-demo/" · Cloudflare: "/".
 * TODOS los enlaces internos y assets de public/ deben pasar por aquí.
 */
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');

export function url(path = '/'): string {
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${BASE}${clean}` || '/';
}

/** Elimina la subruta de un pathname (útil para comparar con la ruta activa). */
export function stripBase(pathname: string): string {
  return BASE && pathname.startsWith(BASE) ? pathname.slice(BASE.length) || '/' : pathname;
}

export const productUrl = (slug: string) => url(`/producto/${slug}/`);
export const categoryUrl = (slug: string) => url(`/categoria/${slug}/`);
export const collectionUrl = (slug: string) => url(`/coleccion/${slug}/`);
