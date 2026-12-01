/** Catálogo ligero para el navegador (carrito, favoritos, pago simulado). Se genera en el build. */
import type { APIRoute } from 'astro';
import { getProductsLite } from '../lib/catalog';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await getProductsLite()), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
