/** robots.txt según el ambiente: la demo no se indexa; producción expone el sitemap. */
import type { APIRoute } from 'astro';
import { IS_DEMO } from '../config/env';

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const body = IS_DEMO
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: ${base}/carrito/\nDisallow: ${base}/pedido/\nDisallow: ${base}/gracias/\n\nSitemap: ${new URL(`${base}/sitemap-index.xml`, site).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
