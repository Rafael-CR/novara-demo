import { test, expect } from '@playwright/test';
import { addVariant, cartCount, setPackage } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('');
  await page.evaluate(() => localStorage.clear());
});

test('no permite agregar sin medidas y actualiza el precio según la tela', async ({ page }) => {
  await page.goto('producto/vestido-aurora/');
  await expect(page.locator('[data-pdp-price] .price__now')).toHaveText('$12,900 MXN'); // satén (preseleccionada)
  await page.locator('.color-pick:has(input[value="crepe-marfil"])').click();
  await expect(page.locator('[data-pdp-price] .price__now')).toHaveText('$11,500 MXN');
  await page.locator('.color-pick:has(input[value="terciopelo-esmeralda"])').click();
  await expect(page.locator('[data-pdp-price] .price__now')).toHaveText('$13,900 MXN');
  await page.locator('[data-add-to-cart]').click();
  await expect(page.locator('[data-error="size"]')).toBeVisible();
  expect(await cartCount(page)).toBe(0);
  await page.locator('.size-pick:has(input[value="A la medida"])').click();
  await expect(page.locator('[data-stock]')).toContainText('3 a 6 semanas');
});

test('selección: telas, cantidades, totales, eliminación y persistencia', async ({ page }) => {
  await page.goto('producto/vestido-aurora/');
  await addVariant(page, 'terciopelo-esmeralda', 'A la medida', 1);
  await addVariant(page, 'crepe-marfil', 'A la medida', 1);
  await addVariant(page, 'crepe-marfil', 'A la medida', 1); // misma variante: suma
  expect(await cartCount(page)).toBe(3);
  await page.goto('producto/vestido-lia/');
  await addVariant(page, 'saten-vino', 'M', 1);

  await page.goto('carrito/');
  const rows = page.locator('.cart-table tbody tr');
  await expect(rows).toHaveCount(3);
  // 13,900 + 2 × 11,500 + 6,900
  await expect(page.locator('.summary__total')).toContainText('$43,800 MXN');
  await expect(page.locator('.summary')).toContainText('Se confirma con el atelier');
  await page.reload();
  await expect(rows).toHaveCount(3);
  await rows.nth(2).locator('[data-qty-inc]').click();
  await expect(page.locator('.summary__total')).toContainText('$50,700 MXN');
  await rows.nth(2).locator('[data-qty-dec]').click();
  await rows.nth(1).locator('[data-remove-line]').click();
  await expect(rows).toHaveCount(2);
  await expect(page.locator('.summary__total')).toContainText('$20,800 MXN');
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-clear-cart]').click();
  await expect(page.locator('[data-cart-page] .empty-state')).toContainText('está vacía');
});

test('oferta: aplica el descuento a la tela elegida', async ({ page }) => {
  await page.goto('producto/blazer-oversize-atelier/');
  await addVariant(page, 'lana-arena', 'M', 1);
  await page.goto('carrito/');
  await expect(page.locator('.summary__discount')).toContainText('$810 MXN');
  await expect(page.locator('.summary__total')).toContainText('$4,590 MXN');
});

test('favoritos: agregar, conservar y eliminar', async ({ page }) => {
  await page.goto('catalogo/');
  await page.locator('[data-grid-item="vestido-selene"] [data-fav-toggle]').click();
  await page.locator('[data-grid-item="trench-atelier"] [data-fav-toggle]').click();
  await expect(page.locator('[data-fav-count]').first()).toHaveText('2');
  await page.goto('favoritos/');
  const cards = page.locator('[data-favorites-page] .card');
  await expect(cards).toHaveCount(2);
  await page.reload();
  await expect(cards).toHaveCount(2);
  await cards.first().locator('[data-fav-toggle]').click();
  await expect(cards).toHaveCount(1);
  await cards.first().locator('[data-fav-toggle]').click();
  await expect(page.locator('[data-favorites-page] .empty-state')).toContainText('Tu lista de favoritos está vacía');
});

test('paquete 1: solicitud de cotización y cita por WhatsApp', async ({ page }) => {
  await setPackage(page, 1);
  await page.goto('producto/vestido-selene/');
  await page.locator('.size-pick:has(input[value="S"])').click();
  await expect(page.locator('[data-buy-now]')).toHaveText('Solicitar esta pieza');
  await page.locator('[data-buy-now]').click();
  await expect(page).toHaveURL(/\/pedido\/$/);
  await page.locator('#c-name').fill('Ana López');
  await page.locator('#c-mode').selectOption('A domicilio (CDMX)');
  await page.locator('[data-send-order]').click();
  const msg = page.locator('#wa-modal [data-wa-message]');
  await expect(msg).toContainText('Hola, me gustaría solicitar una cotización y agendar una cita en NOVARA Atelier:');
  await expect(msg).toContainText('Código: VGA002');
  await expect(msg).toContainText('Medidas: S');
  await expect(msg).toContainText('Tela: Satén de seda · Champagne');
  await expect(msg).toContainText('Subtotal: $14,500 MXN');
  await expect(msg).toContainText('Nombre: Ana López');
  await expect(msg).toContainText('Modalidad: A domicilio (CDMX)');
  await expect(msg).toContainText('Total estimado: $14,500 MXN.');
  await expect(msg).not.toContainText('Anticipo');
  await page.locator('#wa-modal').getByRole('link', { name: 'Simular solicitud enviada' }).click();
  await expect(page.locator('h1:visible')).toHaveText('¡Solicitud enviada!');
});

test('paquete 2: apartar una pieza con anticipo simulado', async ({ page }) => {
  await setPackage(page, 2);
  await page.goto('producto/vestido-selene/');
  await expect(page.locator('[data-buy-now]')).toHaveText('Apartar con anticipo (50 %)');
  await page.locator('.size-pick:has(input[value="A la medida"])').click();
  await page.locator('[data-buy-now]').click();
  await expect(page).toHaveURL(/pago-simulado\/\?p=vestido-selene&c=saten-champagne&s=A\+la\+medida&q=1/);
  await expect(page.locator('.paysim__amount')).toContainText('Anticipo (50 %): $7,250 MXN');
  await page.getByRole('button', { name: 'Simular pago aprobado' }).click();
  await expect(page).toHaveURL(/gracias\/\?tipo=pago&ref=DEMO-/);
  await expect(page.locator('h1:visible')).toHaveText('Anticipo simulado completado');
});

test('paquete 2: solicitud por WhatsApp y link de anticipo del atelier', async ({ page }) => {
  await setPackage(page, 2);
  await page.goto('producto/traje-sastre-valentina/');
  await addVariant(page, 'lana-negra', 'A la medida', 1);
  await page.goto('pedido/');
  await expect(page.locator('.summary__deposit')).toContainText('$4,900 MXN');
  await page.locator('[data-send-order]').click();
  await expect(page.locator('#wa-modal [data-wa-message]')).toContainText('Anticipo (50 %): $4,900 MXN.');
  await page.locator('#wa-modal').getByRole('link', { name: 'Simular link de anticipo del atelier' }).click();
  await expect(page.locator('.paysim__amount')).toContainText('$4,900 MXN');
  await page.getByRole('button', { name: 'Simular pago aprobado' }).click();
  await expect(page.locator('h1:visible')).toHaveText('Anticipo simulado completado');
  expect(await cartCount(page)).toBe(0);
});

test('agenda tu cita: valida fechas y genera el mensaje', async ({ page }) => {
  await page.goto('cita/');
  const iso = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  await page.locator('#a-type').selectOption('Asesoría de diseño');
  await page.locator('#a-date').fill(iso(10));
  await page.locator('#a-event').fill(iso(5)); // evento antes de la cita
  await page.getByRole('button', { name: 'Solicitar cita por WhatsApp' }).click();
  await expect(page.locator('[data-form-error]')).toHaveText('La fecha del evento no puede ser anterior a la cita.');
  await page.locator('#a-event').fill(iso(40));
  await page.getByRole('button', { name: 'Solicitar cita por WhatsApp' }).click();
  const msg = page.locator('#wa-modal [data-wa-message]');
  await expect(msg).toContainText('Hola, me gustaría agendar una cita en NOVARA Atelier:');
  await expect(msg).toContainText('Tipo de cita: Asesoría de diseño');
  await expect(msg).toContainText('Fecha preferida:');
  await expect(msg).not.toContainText('Total estimado');
  await page.locator('#wa-modal').getByRole('link', { name: 'Simular cita solicitada' }).click();
  await expect(page.locator('h1:visible')).toHaveText('¡Cita solicitada!');
});

test('el selector de paquete cambia la interfaz', async ({ page }) => {
  await page.goto('gracias/');
  await setPackage(page, 1);
  await expect(page.locator('.thanks__steps .pkg-1-only')).toBeVisible();
  await expect(page.locator('.thanks__steps .pkg-2-only')).toBeHidden();
  await setPackage(page, 2);
  await expect(page.locator('.thanks__steps .pkg-2-only')).toBeVisible();
  await expect(page.locator('.thanks__steps .pkg-1-only')).toBeHidden();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-package', '2');
});

test('agregar rápido desde la tarjeta del catálogo pide tela y medidas', async ({ page }) => {
  await page.goto('catalogo/');
  const card = page.locator('.card[data-product-id="vestido-aurora"]');
  await card.locator('[data-quick-add]').click();
  const dialog = page.locator('#quick-add');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-qa-price] .price__now')).toHaveText('$12,900 MXN'); // satén
  await dialog.locator('.color-pick:has(input[value="crepe-marfil"])').click();
  await expect(dialog.locator('[data-qa-price] .price__now')).toHaveText('$11,500 MXN');
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog.locator('[data-qa-error]')).toBeVisible();
  expect(await cartCount(page)).toBe(0);
  await dialog.locator('.size-pick:has(input[value="A la medida"])').click();
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#minicart')).toBeVisible();
  expect(await cartCount(page)).toBe(1);
});
