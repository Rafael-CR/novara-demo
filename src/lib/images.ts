/**
 * Resuelve imágenes de src/assets/ a partir de la ruta guardada en el contenido
 * (ej. "products/ply001-negro-front.webp"). Si la imagen no existe, el build falla
 * indicando cuál falta.
 */
import type { ImageMetadata } from 'astro';

const modules = import.meta.glob<{ default: ImageMetadata }>('/src/assets/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });

export function resolveImage(path: string): ImageMetadata {
  const mod = modules[`/src/assets/${path.replace(/^\/+/, '')}`];
  if (!mod) throw new Error(`Imagen no encontrada en src/assets/: "${path}". Ejecuta "node scripts/generate-placeholders.mjs" o agrega el archivo.`);
  return mod.default;
}

export function hasImage(path: string): boolean {
  return `/src/assets/${path.replace(/^\/+/, '')}` in modules;
}
