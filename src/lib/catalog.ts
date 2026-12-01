/**
 * Acceso al catálogo en tiempo de build. Es la única capa que conoce de dónde vienen
 * los datos (hoy: archivos en src/content/). Para migrar a un CMS o API basta con
 * reimplementar estas funciones manteniendo los mismos tipos.
 */
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';
import { resolveImage } from './images';
import { productUrl } from './url';
import { normalize } from './search';
import { variantKey, isSoldOut } from './availability';
import { storeConfig } from '../config/store.config';
import type { ProductLite } from './types';

export type Product = CollectionEntry<'products'>;
export type Category = CollectionEntry<'categories'>;
export type Collection = CollectionEntry<'collections'>;
export type Color = CollectionEntry<'colors'>['data'];

let colorCache: Map<string, Color> | null = null;
export async function getColors(): Promise<Map<string, Color>> {
  if (!colorCache) colorCache = new Map((await getCollection('colors')).map((c) => [c.data.id, c.data]));
  return colorCache;
}

export async function getProducts(): Promise<Product[]> {
  return (await getCollection('products', (p) => p.data.active)).sort(
    (a, b) => b.data.createdAt.getTime() - a.data.createdAt.getTime(),
  );
}

export async function getProductBySlug(slug: string) {
  return (await getProducts()).find((p) => p.data.slug === slug);
}

export async function getCategories(): Promise<Category[]> {
  return (await getCollection('categories')).sort((a, b) => a.data.order - b.data.order);
}

export async function getCollections(): Promise<Collection[]> {
  return (await getCollection('collections')).sort((a, b) => a.data.order - b.data.order);
}

export async function getBanners() {
  return (await getCollection('banners', (b) => b.data.active)).sort((a, b) => a.data.order - b.data.order);
}

export async function getSizeGuide(product: Product) {
  const ref = product.data.sizeGuide ?? (await getEntry(product.data.category))?.data.sizeGuide;
  return ref ? await getEntry(ref) : undefined;
}

/** Ordena tallas según storeConfig.sizeOrder. */
export function sortSizes(sizes: string[]): string[] {
  const order = storeConfig.sizeOrder;
  const idx = (s: string) => (order.indexOf(s) === -1 ? order.length : order.indexOf(s));
  return [...sizes].sort((a, b) => idx(a) - idx(b) || a.localeCompare(b));
}

const liteCache = new Map<string, ProductLite>();

/** Versión ligera para el navegador (carrito, favoritos, filtros, búsqueda). */
export async function toLite(p: Product): Promise<ProductLite> {
  const cached = liteCache.get(p.id);
  if (cached) return cached;
  const d = p.data;
  const colors = await getColors();
  const category = await getEntry(d.category);
  const collections = d.collections.map((c) => c.id);
  const main = d.images.find((i) => i.view === 'front') ?? d.images[0]!;
  const thumb = await getImage({ src: resolveImage(main.src), width: 480, format: 'webp', quality: 75 });
  const productColors = d.colors.map((id) => {
    const c = colors.get(id);
    if (!c) throw new Error(`Color "${id}" del producto ${d.sku} no existe en src/content/colors.json`);
    return c;
  });
  const soldOutByDefault = d.availability === 'soldout';
  const lite: ProductLite = {
    id: p.id,
    sku: d.sku,
    slug: d.slug,
    name: d.name,
    url: productUrl(d.slug),
    image: thumb.src,
    imageAlt: main.alt,
    category: d.category.id,
    categoryName: category?.data.name ?? d.category.id,
    collections,
    price: d.price,
    salePrice: d.salePrice ?? null,
    priceByColor: d.priceByColor,
    colors: productColors,
    sizes: sortSizes(d.sizes),
    unavailable: d.variants.filter((v) => !v.available).map((v) => variantKey(v.color, v.size)),
    soldOutByDefault,
    available: d.variants.filter((v) => v.available).map((v) => variantKey(v.color, v.size)),
    paymentLink: d.paymentLink ?? null,
    variantPaymentLinks: Object.fromEntries(d.variants.filter((v) => v.paymentLink).map((v) => [variantKey(v.color, v.size), v.paymentLink!])),
    featured: d.featured,
    isNew: d.isNew,
    createdAt: d.createdAt.getTime(),
    searchText: normalize(
      [d.name, d.sku, category?.data.name, d.shortDescription, d.description, ...d.tags, ...collections, ...productColors.map((c) => c.name), ...d.materials].join(' '),
    ),
  };
  liteCache.set(p.id, lite);
  return lite;
}

export async function getProductsLite(): Promise<ProductLite[]> {
  return Promise.all((await getProducts()).map(toLite));
}

export async function relatedProducts(p: Product, limit = 4): Promise<Product[]> {
  const all = await getProducts();
  const lites = new Map((await getProductsLite()).map((l) => [l.id, l]));
  const sameCollection = (o: Product) => o.data.collections.some((c) => p.data.collections.some((pc) => pc.id === c.id));
  return all
    .filter((o) => o.id !== p.id)
    .map((o) => ({
      o,
      score: (o.data.category.id === p.data.category.id ? 2 : 0) + (sameCollection(o) ? 1 : 0) - (isSoldOut(lites.get(o.id)!) ? 3 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.o);
}
