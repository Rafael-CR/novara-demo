/**
 * Esquemas del contenido de la tienda.
 * Si un archivo de src/content/ no cumple el esquema, el build falla con un mensaje claro.
 * Para agregar atributos nuevos a los productos basta con añadirlos aquí como opcionales.
 */
import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const imageRef = z.string().min(1).describe('Ruta relativa a src/assets/, ej. products/ply001-negro-front.webp');

const colors = defineCollection({
  loader: file('src/content/colors.json'),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
});

const sizeGuides = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/size-guides' }),
  schema: z.object({
    title: z.string(),
    unit: z.string().default('cm'),
    columns: z.array(z.string()).min(2),
    rows: z.array(z.array(z.string())),
    note: z.string().optional(),
  }),
});

const categories = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/categories' }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    image: imageRef,
    order: z.number().default(0),
    sizeGuide: reference('sizeGuides').optional(),
  }),
});

const productCollections = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/collections' }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    image: imageRef,
    order: z.number().default(0),
  }),
});

const banners = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/banners' }),
  schema: z.object({
    eyebrow: z.string().optional(),
    title: z.string(),
    text: z.string(),
    cta: z.object({ label: z.string(), href: z.string() }),
    image: imageRef,
    imageAlt: z.string(),
    /** Punto horizontal (0–100 %) que se mantiene visible al recortar la foto, sobre todo en celular. */
    focus: z.number().min(0).max(100).optional(),
    order: z.number().default(0),
    active: z.boolean().default(true),
  }),
});

const variantOverride = z.object({
  color: z.string(),
  size: z.string(),
  available: z.boolean(),
  /** Link de pago específico de esta variante (paquete 2). */
  paymentLink: z.url().optional(),
});

const products = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/products' }),
  schema: z
    .object({
      sku: z.string(),
      slug: z.string().regex(/^[a-z0-9-]+$/),
      name: z.string(),
      shortDescription: z.string(),
      description: z.string(),
      category: reference('categories'),
      collections: z.array(reference('collections')).default([]),
      /** Precio base (o "desde" cuando pricing.mode = 'from'). */
      price: z.number().positive(),
      salePrice: z.number().positive().optional(),
      /** Precio por color/tela, cuando varía (ej. seda vs. lana). Si no se indica, se usa `price`. */
      priceByColor: z.record(z.string(), z.number().positive()).default({}),
      currency: z.string().default('MXN'),
      images: z
        .array(
          z.object({
            src: imageRef,
            alt: z.string(),
            view: z.enum(['front', 'back', 'detail', 'model']).default('front'),
            /** Si se indica, la imagen solo se muestra con ese color seleccionado. */
            color: z.string().optional(),
          }),
        )
        .min(1),
      colors: z.array(z.string()).min(1),
      sizes: z.array(z.string()).min(1),
      /** Disponibilidad por defecto de todas las combinaciones talla/color. */
      availability: z.enum(['available', 'soldout']).default('available'),
      /** Excepciones de disponibilidad o links de pago por variante. */
      variants: z.array(variantOverride).default([]),
      materials: z.array(z.string()).default([]),
      features: z.array(z.string()).default([]),
      care: z.array(z.string()).default([]),
      sizeGuide: reference('sizeGuides').optional(),
      tags: z.array(z.string()).default([]),
      featured: z.boolean().default(false),
      isNew: z.boolean().default(false),
      active: z.boolean().default(true),
      paymentLink: z.url().optional(),
      createdAt: z.coerce.date(),
    })
    .refine((p) => p.salePrice === undefined || p.salePrice < p.price, {
      message: 'salePrice debe ser menor que price',
      path: ['salePrice'],
    })
    .refine((p) => p.variants.every((v) => p.colors.includes(v.color) && p.sizes.includes(v.size)), {
      message: 'Cada variante debe usar un color y una talla listados en el producto',
      path: ['variants'],
    })
    .refine((p) => Object.keys(p.priceByColor).every((c) => p.colors.includes(c)), {
      message: 'priceByColor solo puede usar colores listados en el producto',
      path: ['priceByColor'],
    }),
});

const faq = defineCollection({
  loader: file('src/content/faq.json'),
  schema: z.object({
    id: z.string(),
    group: z.string(),
    question: z.string(),
    answer: z.string(),
  }),
});

const legal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number().default(0),
    updatedAt: z.coerce.date(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    mission: z.string().optional(),
    vision: z.string().optional(),
    values: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
    highlights: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
    commitment: z.string().optional(),
    steps: z.array(z.object({ title: z.string(), text: z.string(), time: z.string().optional() })).default([]),
    images: z.array(z.object({ src: imageRef, alt: z.string() })).default([]),
  }),
});

export const collections = {
  colors,
  sizeGuides,
  categories,
  collections: productCollections,
  banners,
  products,
  faq,
  legal,
  pages,
};
