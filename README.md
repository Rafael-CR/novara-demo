# NOVARA Atelier · Plantilla de tienda de moda estática

Tienda en línea **100 % estática** (sin backend ni base de datos) construida con [Astro](https://astro.build).
La demo actual representa un **atelier de alta costura y sastrería para dama** (marca ficticia NOVARA Atelier):
precios «desde» según la tela, piezas a la medida, solicitud de cotización y cita por WhatsApp, y anticipo con
link de pago. Todo es configurable para otro giro (por ejemplo, ropa casual con tallas y precios fijos).

La misma base de código genera dos ambientes:

| Ambiente | Dónde | Qué cambia |
|---|---|---|
| **Demo** (`PUBLIC_STORE_ENV=demo`) | GitHub Pages, bajo `/<repo>/` | Franja «DEMO», selector de paquete 1/2, WhatsApp y pagos **simulados**, `noindex` y `robots.txt` bloqueado, página `/pago-simulado/` |
| **Producción** (`PUBLIC_STORE_ENV=production`) | Cloudflare (Pages o Workers), dominio propio en `/` | Paquete fijo (`storeConfig.package`), WhatsApp real (`wa.me`), links de pago reales, sitemap, canonical y datos estructurados |

## Requisitos

- Node.js **22.22 o superior** (ver `.nvmrc`). CI usa Node 24.
- npm 10+

## Comandos

```bash
npm install
npm run dev                 # desarrollo en http://localhost:4321
npm run build:demo          # build de la demo con base /novara-demo
npm run build:prod          # build de producción con base /
npm run preview             # sirve dist/
npm test                    # pruebas unitarias (Vitest)
npm run test:e2e            # pruebas de aceptación (Playwright, escritorio + móvil)
npm run check               # verificación de tipos (astro check)
npm run check:content       # resumen del catálogo y verificación de imágenes
npm run images:placeholders # genera imágenes de muestra que falten
npm run images:import -- "/ruta/a/fotos"   # importa tus fotos según scripts/photo-map.json
```

Para las pruebas E2E la primera vez: `npx playwright install chromium`.

Variables de entorno (ver `.env.example`):

| Variable | Ejemplo | Uso |
|---|---|---|
| `SITE` | `https://usuario.github.io` · `https://tienda.com` | URL pública sin subruta (canonical, sitemap, Open Graph) |
| `BASE` | `/novara-demo` · `/` | Subruta de publicación |
| `PUBLIC_STORE_ENV` | `demo` · `production` | Ambiente |
| `PUBLIC_DEMO_WHATSAPP` | `5215512345678` | Opcional. Habilita «Probar en WhatsApp» en la demo |

## Estructura

```
src/
├─ config/           store.config.ts (marca, contacto, paquete, funcionalidades) · env.ts
├─ content/          catálogo y textos editables (JSON / Markdown)
│  ├─ products/      un archivo por producto
│  ├─ categories/ collections/ banners/ size-guides/
│  ├─ colors.json    paleta de colores de producto
│  ├─ faq.json       preguntas frecuentes
│  ├─ legal/         aviso de privacidad, términos y políticas (Markdown)
│  └─ pages/         Nosotros (Markdown)
├─ content.config.ts esquemas (el build falla si un dato es inválido)
├─ assets/           imágenes (se optimizan a WebP con srcset en el build)
├─ styles/           tokens.css (identidad visual) · base · components · pages
├─ lib/              lógica pura y testeable: carrito, precios, filtros, búsqueda, WhatsApp, URLs
├─ scripts/          comportamiento en el navegador (carrito rápido, filtros, ficha, pedido)
├─ components/ layouts/ pages/
scripts/             generate-placeholders.mjs · check-content.mjs
tests/unit · tests/e2e
```

**Principios**

- Todo el HTML se genera en el build (bueno para SEO y funciona sin JavaScript para navegar).
  JavaScript solo agrega carrito, favoritos, filtros y simulaciones.
- El carrito guarda **solo** `{producto, color, talla, cantidad}` en `localStorage`; precios y nombres
  siempre se recalculan desde el catálogo publicado (`/catalog.json`). El total se muestra como «estimado».
- Todos los enlaces internos pasan por `url()` (`src/lib/url.ts`) para funcionar igual bajo `/novara-demo/` o `/`.

## Personalizar para un cliente nuevo

1. **Crear el repo** a partir de este (GitHub → *Use this template* o copiar la carpeta).
2. **Marca y contacto:** `src/config/store.config.ts` (nombre, eslogan, WhatsApp, redes, horarios,
   envíos, métodos de pago, `package: 1 | 2`, funcionalidades). Además:
   - `labels`: textos que cambian según el giro (Tela/Medidas vs. Color/Talla, «Tu selección» vs. «Carrito»…).
   - `pricing.mode`: `'from'` muestra «Desde $X» (alta costura) o `'fixed'` precios finales (ropa en serie).
   - `pricing.depositPercent`: anticipo que cobra el link de pago (paquete 2); `null` = pago total.
   - `appointments`: tipos de cita, modalidades y horarios (`null` desactiva la página «Agenda tu cita»).
   - `catalog.filters`: qué filtros se muestran (`category`, `color`, `size`, `price`, `availability`, `new`, `sale`).
3. **Colores y tipografía:** `src/styles/tokens.css`. Las fuentes se importan en `src/layouts/BaseLayout.astro`
   (paquetes `@fontsource/*`, sin depender de Google Fonts).
4. **Logo:** coloca la imagen en `src/assets/brand/` y define `brand.logo: 'brand/logo.png'`.
5. **Catálogo:** edita `src/content/` (ver abajo). No se modifica ningún componente.
6. **Textos legales:** `src/content/legal/*.md`. ⚠️ Los de la demo son ilustrativos; en producción deben
   ajustarse al negocio real y a la LFPDPPP / NOM-247 / PROFECO.

### Agregar o editar un producto

Crea `src/content/products/<codigo>.json`:

```jsonc
{
  "sku": "VGA004",
  "slug": "vestido-celeste",                   // URL: /producto/vestido-celeste/ (y id interno)
  "name": "Vestido Celeste",
  "shortDescription": "Vestido de gala con escote halter.",
  "description": "Texto completo…",
  "category": "vestidos-de-gala",              // id de src/content/categories/
  "collections": ["noche"],                    // ids de src/content/collections/
  "price": 12500,                              // precio base («desde»)
  "priceByColor": { "saten-negro": 13900 },    // opcional: precio distinto por tela/color
  "salePrice": 10625,                          // opcional → oferta (el mismo % aplica a todas las telas)
  "images": [
    { "src": "products/vga004-1.webp", "alt": "…", "view": "front" },
    { "src": "products/vga004-2.webp", "alt": "…", "view": "back" },
    { "src": "products/vga004-detail.webp", "alt": "…", "view": "detail" }
  ],
  "colors": ["crepe-marfil", "saten-negro"],   // ids de src/content/colors.json (telas o colores)
  "sizes": ["A la medida", "XS", "S", "M", "L", "XL"],
  "availability": "available",                 // o "soldout"
  "variants": [],                              // excepciones por combinación (disponibilidad / link de pago)
  "materials": ["…"], "features": ["…"], "care": ["…"],
  "tags": ["gala", "halter"],                  // palabras extra para el buscador
  "featured": false, "isNew": true, "active": true,
  "paymentLink": "https://mpago.la/xxxx",       // opcional (paquete 2): link del anticipo
  "createdAt": "2026-12-01"
}
```

- `active: false` oculta el producto sin borrarlo.
- La guía de tallas se toma de la categoría (`sizeGuide`) o del producto.
- Ejecuta `npm run check:content` y `npm run build`: si falta una imagen o un dato no es válido, el build lo indica.

### Imágenes

Las piezas sin fotografía usan **ilustraciones placeholder** (`npm run images:placeholders`), que nunca
sobrescriben archivos existentes.

Para usar fotos propias o de stock (Unsplash/Pexels permiten uso comercial gratuito):

1. Descárgalas en una carpeta conservando el nombre original de Unsplash (`autor-ID-unsplash.jpg`).
2. Asigna cada foto en `scripts/photo-map.json` (destino → archivo). Para un producto basta con `<sku>-1.webp`:
   la vista 2 y el detalle se generan de la misma foto. Las categorías sin foto toman la de su primer producto.
   Usa `{ "file": "…", "position": "top" }` si el recorte automático no queda bien.
3. Ejecuta `npm run images:import -- "/ruta/a/la/carpeta"`. Los créditos se registran en
   `src/content/credits.json` y se muestran en `/creditos/`.

## Paquetes comerciales

| | Paquete 1 | Paquete 2 |
|---|---|---|
| Catálogo, filtros, favoritos, carrito | ✔ | ✔ |
| Pedido por WhatsApp con mensaje generado | ✔ | ✔ |
| «Apartar con anticipo» con link de pago externo (producto/variante) | — | ✔ |
| Solicitud → WhatsApp → el atelier envía link de pago del anticipo | — | ✔ |

En producción se elige con `storeConfig.package`; lo que no aplica ni siquiera se renderiza.
En la demo el visitante alterna con el selector de la franja superior (se guarda en `localStorage`).

**Links de pago (Mercado Pago / Stripe Payment Links):** se generan en el panel del proveedor y se pegan en
`paymentLink` (producto) o `variants[].paymentLink` (variante). Configura en el proveedor la URL de retorno a
`https://tu-dominio/gracias/?tipo=pago`. Regresar a esa página **no** confirma el pago: el vendedor lo verifica
en su panel. Nunca se colocan llaves privadas en este repo.

## Publicar la demo en GitHub Pages

1. Crea el repo `novara-demo` en GitHub y sube el código (rama `main`).
2. *Settings → Pages → Build and deployment → Source:* **GitHub Actions**.
3. Cada push a `main` ejecuta `.github/workflows/deploy.yml`: pruebas unitarias → build con
   `SITE=https://<usuario>.github.io` y `BASE=/<repo>` (calculados automáticamente) → publicación.
4. Opcional: *Settings → Secrets and variables → Actions → Variables* → `DEMO_WHATSAPP` para el botón «Probar en WhatsApp».

> GitHub Pages **no permite** usarse para operar una tienda en línea o un sitio orientado a transacciones
> comerciales ([límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).
> Por eso ahí solo vive la demo (marca ficticia, sin cobros, `noindex`). La tienda real va en Cloudflare.

## Publicar la tienda en Cloudflare

El resultado del build (`dist/`) es estático y funciona igual en **Cloudflare Pages** o en **Workers Static Assets**
(Cloudflare recomienda Workers para proyectos nuevos; Pages sigue soportado). En ambos:

- Variables de build: `PUBLIC_STORE_ENV=production`, `BASE=/`, `SITE=https://tu-dominio.com`, `NODE_VERSION=24`.
- Comando de build: `npm run build` · Directorio de salida: `dist`.

**Opción A — Cloudflare Pages (Git):** *Workers & Pages → Create → Pages → Connect to Git* → elige el repo,
framework preset *Astro*, agrega las variables y en *Custom domains* conecta el dominio.

**Opción B — Workers Static Assets:** agrega `wrangler.jsonc`:

```jsonc
{
  "name": "tienda-cliente",
  "compatibility_date": "2026-11-01",
  "assets": { "directory": "./dist", "not_found_handling": "404-page" }
}
```

y publica con `npx wrangler deploy` (o conecta el repo con *Workers Builds*). El dominio se asigna en
*Settings → Domains & Routes*.

## Costos estimados

| Concepto | Costo |
|---|---|
| GitHub Pages (demo) | $0 |
| Cloudflare Pages / Workers (sitio estático) | $0 (solicitudes a archivos estáticos ilimitadas en plan gratuito) |
| Dominio `.com` / `.mx` | ~USD 10–25 al año |
| Mercado Pago / Stripe | Sin mensualidad; comisión por venta según el proveedor |

## Limitaciones (por diseño, sin backend)

- Disponibilidad informativa (sin inventario en tiempo real).
- Sin confirmación automática de pagos, registro central de pedidos, cuentas ni cupones.
- Carrito y favoritos viven en el navegador del comprador (por dispositivo).
- El total del carrito es estimado; el vendedor confirma precio y envío.

## Migración futura a un ecommerce con backend

La lógica está aislada para crecer sin reescribir la interfaz:

- `src/lib/catalog.ts` es la única capa que lee el catálogo → puede leer de un CMS headless o una API en el build.
- `src/lib/store.ts` encapsula la persistencia del carrito/favoritos → puede sincronizarse con una API.
- `src/lib/cart.ts`, `filters.ts`, `whatsapp.ts` son funciones puras con pruebas.
- Para pagos con carrito dinámico, confirmación automática (webhooks) o inventario se agrega una función
  serverless (Cloudflare Workers) sin cambiar de hosting.

## Notas técnicas

- Astro está fijado en **7.4.1** porque las versiones ≥ 7.4.2 exigen Node ≥ 22.23.4.
  `npm audit` reporta avisos moderados de Astro ≤ 7.4.6 que **no aplican a este sitio estático**
  (afectan a etiquetas dinámicas con datos del usuario y al adaptador `@astrojs/node`, que no se usan).
  Al actualizar Node, ejecuta `npm install astro@latest`.
