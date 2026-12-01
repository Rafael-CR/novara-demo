#!/usr/bin/env node
/**
 * Revisión rápida del contenido de la tienda (complementa la validación de esquemas del build):
 * cuenta productos por categoría/estado y verifica que existan todas las imágenes referenciadas.
 * Uso: npm run check:content
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const C = join(ROOT, 'src/content');
const read = (d) => readdirSync(join(C, d)).filter((f) => f.endsWith('.json')).map((f) => ({ file: `${d}/${f}`, ...JSON.parse(readFileSync(join(C, d, f), 'utf8')) }));

const products = read('products');
const categories = read('categories');
const collections = read('collections');
const banners = read('banners');
const colors = new Set(JSON.parse(readFileSync(join(C, 'colors.json'), 'utf8')).map((c) => c.id));
const errors = [];

const img = (owner, src) => !existsSync(join(ROOT, 'src/assets', src)) && errors.push(`${owner}: falta la imagen src/assets/${src}`);
for (const p of products) {
  p.images.forEach((i) => img(p.file, i.src));
  p.colors.filter((c) => !colors.has(c)).forEach((c) => errors.push(`${p.file}: color "${c}" no existe en colors.json`));
}
[...categories, ...collections, ...banners].forEach((x) => img(x.file, x.image));
const skus = products.map((p) => p.sku);
skus.filter((s, i) => skus.indexOf(s) !== i).forEach((s) => errors.push(`SKU duplicado: ${s}`));

const active = products.filter((p) => p.active !== false);
const soldout = active.filter((p) => p.availability === 'soldout');
console.log(`Productos: ${products.length} (activos ${active.length})`);
for (const c of categories) console.log(`  · ${c.name}: ${active.filter((p) => p.category === c.file.replace(/^categories\/|\.json$/g, '')).length}`);
console.log(`Nuevos: ${active.filter((p) => p.isNew).length} · Destacados: ${active.filter((p) => p.featured).length} · En oferta: ${active.filter((p) => p.salePrice).length} · Agotados: ${soldout.length}`);
console.log(`Con link de pago: ${active.filter((p) => p.paymentLink || p.variants?.some((v) => v.paymentLink)).length}`);
console.log(`Categorías: ${categories.length} · Colecciones: ${collections.length} · Banners: ${banners.length}`);
if (errors.length) {
  console.error(`\n${errors.length} problema(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log('\nContenido OK.');
