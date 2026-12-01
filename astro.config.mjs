// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Variables de entorno (se definen en el workflow de CI o en la línea de comandos):
 *  - SITE: URL pública sin subruta. GitHub Pages: https://<usuario>.github.io · Cloudflare: https://tudominio.com
 *  - BASE: subruta. GitHub Pages (project site): /novara-demo · Cloudflare / dominio propio: /
 *  - PUBLIC_STORE_ENV: demo | production
 */
const SITE = process.env.SITE ?? 'http://localhost:4321';
const BASE = process.env.BASE ?? '/';
const STORE_ENV = process.env.PUBLIC_STORE_ENV ?? 'demo';
const isProduction = STORE_ENV === 'production';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  // El sitemap solo se genera para la tienda oficial: la demo no debe indexarse.
  integrations: isProduction ? [sitemap({ filter: (page) => !/\/(carrito|pedido|gracias|favoritos)\/?$/.test(page) })] : [],
  image: { responsiveStyles: true },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
