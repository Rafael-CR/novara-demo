import type { ProductLite } from '../../src/lib/types';

export function lite(over: Partial<ProductLite> = {}): ProductLite {
  return {
    id: 'ply001',
    sku: 'PLY001',
    slug: 'playera-oversize-essential',
    name: 'Playera Oversize Essential',
    url: '/producto/playera-oversize-essential/',
    image: '/img.webp',
    imageAlt: '',
    category: 'playeras',
    categoryName: 'Playeras',
    collections: ['esenciales'],
    price: 349,
    salePrice: null,
    priceByColor: {},
    colors: [
      { id: 'beige', name: 'Beige', hex: '#D4C5B0' },
      { id: 'negro', name: 'Negro', hex: '#171717' },
    ],
    sizes: ['S', 'M', 'L'],
    unavailable: [],
    soldOutByDefault: false,
    available: [],
    paymentLink: null,
    variantPaymentLinks: {},
    featured: false,
    isNew: false,
    createdAt: 0,
    searchText: 'playera oversize essential playeras algodon camiseta',
    ...over,
  };
}

export const ply = lite();
export const pan = lite({
  id: 'pan001',
  sku: 'PAN001',
  slug: 'pantalon-cargo-urban',
  name: 'Pantalón Cargo Urban',
  category: 'pantalones',
  categoryName: 'Pantalones',
  price: 599,
  colors: [{ id: 'negro', name: 'Negro', hex: '#171717' }],
  sizes: ['30', '32'],
  searchText: 'pantalon cargo urban pantalones utilitario',
});
