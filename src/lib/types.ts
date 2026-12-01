/**
 * Representación ligera de un producto que se comparte con el navegador
 * (carrito, favoritos, filtros y búsqueda). Se genera en el build desde el catálogo.
 */
export interface ProductLite {
  id: string;
  sku: string;
  slug: string;
  name: string;
  url: string;
  image: string;
  imageAlt: string;
  category: string;
  categoryName: string;
  collections: string[];
  /** Precio base (el menor de todas las telas/colores). */
  price: number;
  salePrice: number | null;
  /** Precio por color/tela cuando difiere del base. */
  priceByColor: Record<string, number>;
  colors: { id: string; name: string; hex: string }[];
  sizes: string[];
  /** Combinaciones NO disponibles, en formato "color|talla". */
  unavailable: string[];
  /** Si true, ninguna combinación está disponible salvo las listadas en `available`. */
  soldOutByDefault: boolean;
  /** Excepciones disponibles cuando soldOutByDefault es true. */
  available: string[];
  paymentLink: string | null;
  /** Links de pago por variante, "color|talla" → URL. */
  variantPaymentLinks: Record<string, string>;
  featured: boolean;
  isNew: boolean;
  createdAt: number;
  searchText: string;
}

export interface CartLine {
  productId: string;
  color: string;
  size: string;
  qty: number;
}

export type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'name' | 'discount';

export interface FilterState {
  q: string;
  categories: string[];
  sizes: string[];
  colors: string[];
  priceMin: number | null;
  priceMax: number | null;
  inStock: boolean;
  isNew: boolean;
  onSale: boolean;
  sort: SortKey;
}
