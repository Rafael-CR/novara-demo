/**
 * Ambiente de publicación. Se define con PUBLIC_STORE_ENV en el build:
 *  - demo: GitHub Pages. Datos ficticios, compras simuladas, selector de paquete, noindex.
 *  - production: Cloudflare. Datos reales, WhatsApp y links de pago reales, indexable.
 */
export type StoreEnv = 'demo' | 'production';

const raw = (import.meta.env.PUBLIC_STORE_ENV ?? 'demo') as string;
export const STORE_ENV: StoreEnv = raw === 'production' ? 'production' : 'demo';
export const IS_DEMO = STORE_ENV === 'demo';

/** Número opcional para "Probar en WhatsApp" en la demo (no se guarda en el repo). */
export const DEMO_WHATSAPP: string = ((import.meta.env.PUBLIC_DEMO_WHATSAPP as string | undefined) ?? '').replace(/\D/g, '');
