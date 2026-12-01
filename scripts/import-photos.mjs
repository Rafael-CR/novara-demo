#!/usr/bin/env node
/**
 * Importa fotografías locales (p. ej. descargadas de Unsplash) a src/assets/ según
 * scripts/photo-map.json, con el MISMO nombre de archivo que usa el catálogo.
 *
 *   node scripts/import-photos.mjs "/ruta/a/mis/fotos"
 *
 * - Recorta cada foto a la proporción de su uso (producto 4:5, banner 16:9, etc.)
 *   centrando la zona de mayor interés.
 * - Si un producto solo tiene foto principal (<sku>-1), genera también la vista 2 y el
 *   detalle a partir de la misma foto para que la galería sea consistente.
 * - Si una categoría no tiene foto asignada, usa la foto principal de su primer producto.
 * - Registra autor y enlace en src/content/credits.json a partir del nombre de archivo
 *   de Unsplash: "<autor>-<id>-unsplash.jpg".
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname;
const SRC = process.argv[2];
if (!SRC || !existsSync(SRC)) {
  console.error('Uso: node scripts/import-photos.mjs "/ruta/a/la/carpeta/de/fotos"');
  process.exit(1);
}
const ASSETS = join(ROOT, 'src/assets');
const CONTENT = join(ROOT, 'src/content');
const map = JSON.parse(readFileSync(join(ROOT, 'scripts/photo-map.json'), 'utf8'));
const CREDITS = join(CONTENT, 'credits.json');
const credits = existsSync(CREDITS) ? JSON.parse(readFileSync(CREDITS, 'utf8')) : [];

const SIZE = { products: [1000, 1250], categories: [800, 1000], collections: [1200, 900], banners: [1920, 1080], pages: [1200, 900] };

/** "kate-skumen-PJRabkuH3_Q-unsplash.jpg" → { author: "Kate Skumen", id: "PJRabkuH3_Q" } */
function parseUnsplash(file) {
  const m = basename(file).match(/^(.*)-([A-Za-z0-9_-]{11})-unsplash\.\w+$/);
  if (!m) return null;
  const author = m[1].replace(/-+$/, '').split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  return { author, id: m[2] };
}

/**
 * zoom > 1 recorta más cerca (vista 2 y detalle). `focus` = 'detail' centra en la prenda
 * (zona media) en lugar de la cara. `position` permite forzar el recorte: top, bottom, center…
 */
async function write(entry, target, zoom = 1, focus = 'attention') {
  const srcFile = typeof entry === 'string' ? entry : entry.file;
  const position = typeof entry === 'string' ? undefined : entry.position;
  const [w, h] = SIZE[target.split('/')[0]] ?? [1200, 1200];
  const input = join(SRC, srcFile);
  if (!existsSync(input)) throw new Error(`No existe ${input}`);
  let img = sharp(input).rotate();
  if (typeof entry === 'object' && (entry.flip || entry.veil) && entry.layout !== 'split' && zoom === 1) {
    // flip: espejo horizontal (para pasar a la persona al lado derecho).
    // veil: velo marfil degradado en el lado izquierdo para que el texto oscuro del hero se lea.
    let base = sharp(input).rotate();
    if (entry.flip) base = base.flop();
    const layers = [];
    if (entry.veil) {
      const op = typeof entry.veil === 'number' ? entry.veil : 0.78;
      layers.push({
        input: Buffer.from(
          `<svg width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#F3EFE8" stop-opacity="${op}"/><stop offset="0.3" stop-color="#F3EFE8" stop-opacity="${op * 0.8}"/><stop offset="0.55" stop-color="#F3EFE8" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
        ),
      });
    }
    const resized = await base.resize(w, h, { fit: 'cover', position: position ?? 'centre' }).toBuffer();
    img = sharp(resized).composite(layers);
  } else if (typeof entry === 'object' && entry.layout === 'split') {
    // Foto vertical en un formato horizontal: la foto completa a la derecha (donde el hero la enfoca)
    // sobre un fondo marfil hecho con la misma foto desenfocada, para que el texto de la izquierda se lea.
    const bg = await sharp(input).rotate().resize(w, h, { fit: 'cover' }).blur(40).modulate({ brightness: 1.1 }).toBuffer();
    const veil = Buffer.from(`<svg width="${w}" height="${h}"><rect width="100%" height="100%" fill="#F3EFE8" fill-opacity="0.72"/></svg>`);
    const photo = await sharp(input).rotate().resize({ height: h }).toBuffer();
    const { width: pw } = await sharp(photo).metadata();
    const left = Math.min(w - pw, Math.round(w * (entry.center ?? 0.74) - pw / 2));
    img = sharp(bg).composite([{ input: veil }, { input: photo, left, top: 0 }]);
  } else if (zoom > 1) {
    const W = Math.round(w * zoom);
    const H = Math.round(h * zoom);
    const base = await img.resize(W, H, { fit: 'cover', position: focus === 'detail' ? 'centre' : (position ?? sharp.strategy.attention) }).toBuffer();
    const cy = focus === 'detail' ? 0.6 : 0.4; // centro vertical del recorte
    const top = Math.min(H - h, Math.max(0, Math.round(H * cy - h / 2)));
    img = sharp(base).extract({ left: Math.round((W - w) / 2), top, width: w, height: h });
  } else {
    img = img.resize(w, h, { fit: 'cover', position: position ?? sharp.strategy.attention });
  }
  const out = join(ASSETS, target);
  mkdirSync(dirname(out), { recursive: true });
  await img.webp({ quality: 82 }).toFile(out);
  const u = parseUnsplash(srcFile);
  const i = credits.findIndex((c) => c.file === target);
  if (i >= 0) credits.splice(i, 1);
  if (u) {
    const url = `https://unsplash.com/photos/${u.id}`;
    credits.push({ file: target, provider: 'unsplash', photoId: u.id, author: u.author, authorUrl: url, photoUrl: url, source: srcFile });
  }
}

const entries = Object.entries(map).filter(([k]) => !k.startsWith('_'));
let n = 0;
for (const [target, srcFile] of entries) {
  await write(srcFile, target);
  n++;
  // Producto con solo foto principal: generar vista 2 y detalle de la misma foto
  const m = target.match(/^products\/(.+)-1\.webp$/);
  if (m) {
    const sku = m[1];
    if (!map[`products/${sku}-2.webp`]) (await write(srcFile, `products/${sku}-2.webp`, 1.3), n++);
    if (!map[`products/${sku}-detail.webp`]) (await write(srcFile, `products/${sku}-detail.webp`, 2.4, 'detail'), n++);
  }
}

// Categorías sin foto asignada: usar la foto principal del primer producto con foto
const products = readdirSync(join(CONTENT, 'products')).map((f) => JSON.parse(readFileSync(join(CONTENT, 'products', f), 'utf8')));
for (const f of readdirSync(join(CONTENT, 'categories'))) {
  const cat = f.replace(/\.json$/, '');
  const target = `categories/${cat}.webp`;
  if (map[target]) continue;
  const withPhoto = products.find((p) => p.category === cat && map[`products/${p.sku.toLowerCase()}-1.webp`]);
  if (withPhoto) (await write(map[`products/${withPhoto.sku.toLowerCase()}-1.webp`], target), n++);
}

writeFileSync(CREDITS, JSON.stringify(credits, null, 2) + '\n');
console.log(`Importadas ${n} imágenes. Créditos: ${credits.length}.`);
