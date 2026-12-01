#!/usr/bin/env node
/**
 * Genera imágenes placeholder (WebP) para todas las imágenes referenciadas en src/content/
 * que todavía no existan en src/assets/.
 *
 *  - Productos: silueta de la prenda en el color de cada variante (frontal, posterior y detalle).
 *  - Categorías, colecciones, banners y páginas: composiciones con siluetas.
 *
 * Las fotografías reales se colocan con el MISMO nombre de archivo y este script las respeta
 * (nunca sobrescribe un archivo existente, salvo con --force).
 *
 * Uso: node scripts/generate-placeholders.mjs [--force]
 */
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname;
const CONTENT = join(ROOT, 'src/content');
const ASSETS = join(ROOT, 'src/assets');
const FORCE = process.argv.includes('--force');

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const readDir = (d) => readdirSync(join(CONTENT, d)).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.replace(/\.json$/, ''), ...readJson(join(CONTENT, d, f)) }));

const colors = Object.fromEntries(readJson(join(CONTENT, 'colors.json')).map((c) => [c.id, c.hex]));
const products = readDir('products');
const categories = readDir('categories');
const collections = readDir('collections');
const banners = readDir('banners');

// ---------- utilidades de color ----------
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => rgbToHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t));
const luminance = (h) => {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const lineColor = (fill) => (luminance(fill) > 0.55 ? mix(fill, '#000000', 0.28) : mix(fill, '#ffffff', 0.22));

// ---------- siluetas (caja de 400x500) ----------
const LS_BODY = 'M120,60 L170,40 Q200,72 230,40 L280,60 L338,112 L372,330 L336,342 L292,170 L288,440 L112,440 L108,170 L64,342 L28,330 L62,112 Z';
const SHAPES = {
  tee: {
    body: 'M120,60 L170,40 Q200,72 230,40 L280,60 L352,122 L312,172 L282,152 L282,440 L118,440 L118,152 L88,172 L48,122 Z',
    front: ['M170,40 Q200,80 230,40'],
  },
  longsleeve: { body: LS_BODY, front: ['M170,40 Q200,80 230,40', 'M118,420 L282,420'] },
  crewneck: { body: LS_BODY, front: ['M168,40 Q200,86 232,40', 'M112,416 L288,416', 'M180,120 L220,120'] },
  halfzip: { body: LS_BODY, front: ['M172,30 L172,52 Q200,62 228,52 L228,30', 'M200,58 L200,190', 'M112,416 L288,416'] },
  shirt: {
    body: 'M120,60 L172,36 L200,60 L228,36 L280,60 L338,112 L372,330 L336,342 L292,170 L290,450 L110,450 L108,170 L64,342 L28,330 L62,112 Z',
    front: ['M172,36 L200,84 L228,36', 'M200,84 L200,450', 'M200,130 h0.1 M200,190 h0.1 M200,250 h0.1 M200,310 h0.1 M200,370 h0.1', 'M228,140 h34 v40 h-34 Z'],
  },
  hoodie: {
    body: 'M132,64 Q140,4 200,4 Q260,4 268,64 L284,62 L340,114 L372,330 L336,342 L292,170 L288,440 L112,440 L108,170 L64,342 L28,330 L60,114 L116,62 Z',
    front: ['M150,64 Q200,108 250,64', 'M188,92 L184,150 M212,92 L216,150', 'M140,320 L260,320 L280,390 L120,390 Z', 'M112,420 L288,420'],
  },
  jacket: {
    body: 'M116,62 L170,36 Q200,56 230,36 L284,62 L342,114 L374,336 L336,346 L294,172 L292,440 L108,440 L106,172 L64,346 L26,336 L58,114 Z',
    front: ['M200,52 L200,440', 'M108,412 L292,412', 'M126,250 L170,250 M230,250 L274,250', 'M310,190 l20,0 l4,30 l-20,0 Z'],
  },
  puffer: {
    body: 'M112,64 L170,34 Q200,54 230,34 L288,64 L346,116 L378,336 L338,348 L296,176 L296,440 L104,440 L104,176 L62,348 L22,336 L54,116 Z',
    front: ['M200,50 L200,440', 'M104,120 Q200,134 296,120', 'M104,200 Q200,214 296,200', 'M104,280 Q200,294 296,280', 'M104,360 Q200,374 296,360'],
  },
  trench: {
    body: 'M116,62 L168,30 L200,70 L232,30 L284,62 L342,114 L374,346 L336,356 L294,172 L316,486 L84,486 L106,172 L64,356 L26,346 L58,114 Z',
    front: ['M168,30 L210,150 L200,486', 'M232,30 L190,150', 'M100,262 L300,262', 'M98,252 h204 v20 h-204 Z', 'M226,170 h0.1 M226,220 h0.1 M174,170 h0.1 M174,220 h0.1'],
  },
  pants: {
    body: 'M128,40 L272,40 L294,470 L216,470 L200,160 L184,470 L106,470 Z',
    front: ['M128,62 L272,62', 'M200,62 L200,160', 'M140,90 Q160,120 180,90', 'M276,210 h20 v50 h-20 Z'],
  },
  cap: {
    body: 'M90,300 Q90,150 200,150 Q310,150 310,300 Z M90,300 Q200,280 360,330 Q330,350 210,330 Q120,320 90,300 Z',
    front: ['M200,150 L200,300', 'M150,160 Q130,230 140,300', 'M250,160 Q270,230 260,300', 'M175,240 h50'],
  },
  tote: {
    body: 'M100,170 L300,170 L310,460 L90,460 Z M140,170 Q140,70 200,70 Q260,70 260,170 L246,170 Q246,86 200,86 Q154,86 154,170 Z',
    front: ['M100,200 L300,200', 'M170,300 h60'],
  },
  beanie: {
    body: 'M100,330 Q100,140 200,140 Q300,140 300,330 Z M90,320 h220 v70 h-220 Z',
    front: ['M130,330 L130,180 M160,330 L160,150 M200,330 L200,140 M240,330 L240,150 M270,330 L270,180', 'M90,345 h220 M90,365 h220', 'M180,350 h40 v24 h-40 Z'],
  },
  belt: {
    body: 'M60,300 Q60,240 120,240 L340,240 Q360,240 360,260 L360,300 Q360,320 340,320 L120,320 Q60,320 60,300 Z',
    front: ['M300,232 h40 v96 h-40 Z', 'M318,280 h50', 'M100,280 h0.1 M130,280 h0.1 M160,280 h0.1 M190,280 h0.1'],
  },
  // --- Alta costura (dama) ---
  gown: {
    body: 'M160,40 L176,28 Q200,58 224,28 L240,40 L250,92 Q242,150 236,182 L304,482 Q200,500 96,482 L164,182 Q158,150 150,92 Z',
    front: ['M176,28 L166,8 M224,28 L234,8', 'M164,182 Q200,194 236,182', 'M200,194 L196,480'],
  },
  mermaid: {
    body: 'M160,40 L176,28 Q200,58 224,28 L240,40 L250,92 Q246,180 240,330 L296,484 Q200,498 104,484 L160,330 Q154,180 150,92 Z',
    front: ['M160,40 L118,70 L106,250 M240,40 L282,70 L294,250', 'M162,176 Q200,186 238,176', 'M160,330 Q200,342 240,330'],
  },
  cocktail: {
    body: 'M160,40 L176,28 Q200,58 224,28 L240,40 L250,92 Q244,150 238,176 L292,372 Q200,388 108,372 L162,176 Q156,150 150,92 Z',
    front: ['M176,28 L170,10 M224,28 L230,10', 'M162,176 Q200,186 238,176', 'M150,200 Q200,206 250,200 M140,240 Q200,246 260,240'],
  },
  blazer: {
    body: 'M116,62 L172,34 L200,64 L228,34 L284,62 L342,114 L374,336 L336,346 L294,172 L292,420 L108,420 L106,172 L64,346 L26,336 L58,114 Z',
    front: ['M172,34 L200,190 L228,34', 'M172,34 L146,104 L186,126', 'M228,34 L254,104 L214,126', 'M200,190 L200,420', 'M214,230 h0.1 M214,280 h0.1', 'M124,300 h44 M232,300 h44'],
  },
  blouse: {
    body: LS_BODY,
    front: ['M168,40 Q200,70 232,40', 'M184,52 Q166,70 186,86 Q200,72 200,58 Q200,72 214,86 Q234,70 216,52 Z', 'M196,84 L186,140 M204,84 L214,140', 'M112,416 L288,416'],
  },
};

const SHAPE_BY_SKU = { VGA003: 'mermaid', ABR003: 'trench', BLU003: 'shirt', TSA001: 'suit', TSA002: 'suit', TSA003: 'suit' };
const SHAPE_BY_CATEGORY = {
  'vestidos-de-gala': 'gown', 'vestidos-de-coctel': 'cocktail', 'trajes-sastre': 'suit', blazers: 'blazer', blusas: 'blouse', abrigos: 'trench',
  // Catálogo casual (si se reutiliza la plantilla con ropa casual)
  playeras: 'tee', camisas: 'shirt', pantalones: 'pants', sudaderas: 'hoodie', chamarras: 'jacket', accesorios: 'cap',
};

const BG_A = '#f3efe8';
const BG_B = '#e3d9cb';

/** Prendas superiores: se comprimen en vertical para lograr proporciones realistas. */
const SHORT_TOPS = new Set(['tee', 'longsleeve', 'crewneck', 'halfzip', 'shirt', 'hoodie', 'jacket', 'puffer', 'blazer', 'blouse']);

function garment(shapeName, fill, opts) {
  if (shapeName === 'suit') {
    const { x, y, scale } = opts;
    return garment('pants', fill, { ...opts, x: x + 30 * scale, y: y + 150 * scale, scale: scale * 0.85 }) + garment('blazer', fill, { ...opts, y: y - 20 * scale });
  }
  let { x, y, scale, back = false, flip = false } = opts;
  const s = SHAPES[shapeName];
  const sy = SHORT_TOPS.has(shapeName) ? 0.78 : 1;
  y += ((1 - sy) * 470 * scale) / 2 + (1 - sy) * 60 * scale;
  const stroke = lineColor(fill);
  const details = back ? [] : s.front;
  const t = `translate(${x},${y}) scale(${flip ? -scale : scale},${scale * sy})${flip ? ' translate(-400,0)' : ''}`;
  return `<g transform="${t}">
    <path d="${s.body}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" fill-rule="nonzero"/>
    ${details.map((d) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>`).join('')}
  </g>`;
}

function frame(w, h, inner, { bgA = BG_A, bgB = BG_B } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${bgA}"/><stop offset="1" stop-color="${bgB}"/></linearGradient>
    <radialGradient id="sh" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#000" stop-opacity="0.16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#000" flood-opacity="0.12"/></filter>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>
  ${inner}
</svg>`;
}

function productSvg(shape, fill, view) {
  const W = 1000, H = 1250;
  if (view === 'detail') {
    const stroke = lineColor(fill);
    let lines = '';
    for (let i = -H; i < W + H; i += 18) lines += `<path d="M${i},0 L${i + H},${H}" stroke="${stroke}" stroke-width="3" opacity="0.35"/>`;
    for (let i = 0; i < W + H; i += 18) lines += `<path d="M${i},0 L${i - H},${H}" stroke="${stroke}" stroke-width="1.5" opacity="0.2"/>`;
    return frame(W, H, `<rect width="100%" height="100%" fill="${fill}"/>${lines}
      <path d="M0,${H * 0.62} Q${W / 2},${H * 0.56} ${W},${H * 0.64}" stroke="${stroke}" stroke-width="5" fill="none" stroke-dasharray="16 12" opacity="0.8"/>`);
  }
  const scale = 1.95;
  const inner = `<ellipse cx="500" cy="1120" rx="330" ry="40" fill="url(#sh)"/>
    <g filter="url(#soft)">${garment(shape, fill, { x: 500 - 200 * scale, y: 150, scale, back: view === 'back' })}</g>`;
  return frame(W, H, inner);
}

function sceneSvg(W, H, items, opts = {}) {
  const inner = items
    .map((it) => `<ellipse cx="${it.x + 200 * it.scale}" cy="${it.y + 470 * it.scale}" rx="${150 * it.scale}" ry="${18 * it.scale}" fill="url(#sh)"/>
      <g filter="url(#soft)">${garment(it.shape, it.fill, it)}</g>`)
    .join('');
  return frame(W, H, inner, opts);
}

const jobs = [];
const add = (rel, svgFn) => jobs.push({ rel, svgFn });

for (const p of products) {
  const shape = SHAPE_BY_SKU[p.sku] ?? SHAPE_BY_CATEGORY[p.category] ?? 'tee';
  for (const img of p.images) {
    const fill = colors[img.color ?? p.colors[0]] ?? '#cccccc';
    add(img.src, () => productSvg(shape, fill, img.view));
  }
}

const CAT_FILL = { 'vestidos-de-gala': '#151515', 'vestidos-de-coctel': '#5c1f2b', 'trajes-sastre': '#cdbba0', blazers: '#1a1a1a', blusas: '#f1ebdf', abrigos: '#b48a5e' };
for (const c of categories) {
  add(c.image, () => sceneSvg(800, 1000, [{ shape: SHAPE_BY_CATEGORY[c.id], fill: CAT_FILL[c.id] ?? '#8b8176', x: 400 - 1.5 * 200, y: 150, scale: 1.5 }]));
}

const COLLECTION_SCENES = {
  noche: [
    { shape: 'gown', fill: '#151515', x: 140, y: 120, scale: 1.4 },
    { shape: 'gown', fill: '#d9c3a0', x: 600, y: 120, scale: 1.4 },
  ],
  'atelier-esencial': [
    { shape: 'suit', fill: '#cdbba0', x: 120, y: 160, scale: 1.3 },
    { shape: 'blouse', fill: '#f1ebdf', x: 640, y: 260, scale: 1.1 },
  ],
  'otono-invierno-2026': [
    { shape: 'trench', fill: '#b48a5e', x: 140, y: 120, scale: 1.3 },
    { shape: 'blazer', fill: '#e6ddcb', x: 620, y: 260, scale: 1.1 },
  ],
};
for (const c of collections) add(c.image, () => sceneSvg(1200, 900, COLLECTION_SCENES[c.id] ?? COLLECTION_SCENES.noche));

const BANNER_SCENES = {
  '01-atelier': { bg: ['#ece4d8', '#cdbda6'], items: [
    { shape: 'gown', fill: '#151515', x: 1020, y: 90, scale: 1.75 },
    { shape: 'suit', fill: '#cdbba0', x: 1480, y: 200, scale: 1.35 },
  ] },
  '02-noche': { bg: ['#2a2622', '#0f0e0d'], items: [
    { shape: 'gown', fill: '#d9c3a0', x: 980, y: 90, scale: 1.75 },
    { shape: 'mermaid', fill: '#8e1b22', x: 1440, y: 90, scale: 1.75 },
  ] },
  '03-proceso': { bg: ['#f5f1ea', '#e0d3c0'], items: [
    { shape: 'blazer', fill: '#1a1a1a', x: 1000, y: 200, scale: 1.4 },
    { shape: 'blouse', fill: '#f1ebdf', x: 1480, y: 260, scale: 1.2 },
  ] },
};
for (const b of banners) {
  const sc = BANNER_SCENES[b.id] ?? BANNER_SCENES['01-atelier'];
  add(b.image, () => sceneSvg(1920, 1080, sc.items, { bgA: sc.bg[0], bgB: sc.bg[1] }));
}

add('pages/nosotros-1.webp', () => sceneSvg(1200, 900, [
  { shape: 'gown', fill: '#efe8da', x: 120, y: 100, scale: 1.4 },
  { shape: 'blazer', fill: '#4a4a4d', x: 640, y: 240, scale: 1.1 },
]));
add('pages/nosotros-2.webp', () => sceneSvg(1200, 900, [
  { shape: 'blouse', fill: '#d8c7ae', x: 140, y: 220, scale: 1.05 },
  { shape: 'cocktail', fill: '#1c2541', x: 640, y: 160, scale: 1.25 },
]));
add('pages/proceso-1.webp', () => sceneSvg(1200, 900, [
  { shape: 'cocktail', fill: '#5c1f2b', x: 160, y: 140, scale: 1.3 },
  { shape: 'suit', fill: '#4a4a4d', x: 640, y: 200, scale: 1.15 },
]));

// Imagen para compartir en redes (Open Graph) — va en public/ porque se referencia por URL absoluta.
const ogPath = join(ROOT, 'public/og-default.jpg');

let created = 0;
for (const { rel, svgFn } of jobs) {
  const out = join(ASSETS, rel);
  if (!FORCE && existsSync(out)) continue;
  mkdirSync(dirname(out), { recursive: true });
  await sharp(Buffer.from(svgFn())).webp({ quality: 82 }).toFile(out);
  created++;
}
if (FORCE || !existsSync(ogPath)) {
  const og = sceneSvg(1200, 630, [
    { shape: 'gown', fill: '#151515', x: 700, y: 40, scale: 1.1 },
    { shape: 'blazer', fill: '#cdbba0', x: 930, y: 180, scale: 0.8 },
  ]).replace('</svg>', `<text x="80" y="300" font-family="Georgia, serif" font-size="96" letter-spacing="14" fill="#171717">NOVARA</text>
    <text x="84" y="370" font-family="Arial, sans-serif" font-size="30" fill="#5f574e">Alta costura hecha a tu medida.</text></svg>`);
  await sharp(Buffer.from(og)).jpeg({ quality: 82 }).toFile(ogPath);
  created++;
}
console.log(`Placeholders: ${created} imagen(es) generadas, ${jobs.length + 1 - created} ya existían.`);
