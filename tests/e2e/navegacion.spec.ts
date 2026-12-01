import { test, expect } from '@playwright/test';
import { isMobile } from './helpers';

const PAGES = [
  ['', 'Alta costura a tu medida'],
  ['catalogo/', 'Catálogo'],
  ['categorias/', 'Categorías'],
  ['categoria/vestidos-de-gala/', 'Vestidos de gala'],
  ['colecciones/', 'Colecciones'],
  ['coleccion/noche/', 'Colección Noche'],
  ['novedades/', 'Novedades'],
  ['ofertas/', 'Ofertas'],
  ['producto/vestido-aurora/', 'Vestido Aurora'],
  ['favoritos/', 'Favoritos'],
  ['carrito/', 'Tu selección'],
  ['pedido/', 'Solicitud de cotización y cita'],
  ['gracias/', '¡Solicitud enviada!'],
  ['cita/', 'Agenda tu cita'],
  ['proceso/', 'El proceso'],
  ['nosotros/', 'Nuestra historia'],
  ['contacto/', 'Contacto'],
  ['preguntas-frecuentes/', 'Preguntas frecuentes'],
  ['legal/aviso-de-privacidad/', 'Aviso de privacidad'],
  ['legal/terminos-y-condiciones/', 'Términos y condiciones'],
  ['legal/politica-de-envios/', 'Política de entregas'],
  ['legal/politica-de-cambios/', 'Política de ajustes'],
  ['legal/politica-de-devoluciones/', 'Política de cancelaciones y devoluciones'],
  ['legal/metodos-de-pago/', 'Métodos de pago'],
] as const;

test.describe('navegación', () => {
  for (const [path, h1] of PAGES) {
    test(`muestra /${path}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1').first()).toHaveText(h1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(page.locator('.demo-bar')).toBeVisible();
      // Sin desplazamiento horizontal
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }

  test('menú principal y móvil', async ({ page }) => {
    await page.goto('');
    if (isMobile(page)) {
      await page.getByRole('button', { name: 'Abrir menú' }).click();
      await expect(page.locator('#mobile-menu')).toBeVisible();
      await expect(page.locator('#mobile-menu .mobile-nav__cta')).toHaveText('Agenda tu cita');
      await page.locator('#mobile-menu').getByRole('link', { name: 'Ofertas' }).click();
    } else {
      await page.locator('.main-nav').getByRole('button', { name: /Categorías/ }).click();
      await expect(page.locator('#submenu-categorias')).toBeVisible();
      await page.locator('.main-nav').getByRole('link', { name: 'Ofertas' }).click();
    }
    await expect(page).toHaveURL(/\/novara-demo\/ofertas\/$/);
  });

  test('robots.txt de la demo bloquea indexación y la 404 existe', async ({ request }) => {
    expect(await (await request.get('robots.txt')).text()).toContain('Disallow: /');
    expect((await request.get('404.html')).status()).toBe(200);
  });
});
