import { test, expect, type Page } from '@playwright/test';
import { isMobile } from './helpers';

const visibleCards = (page: Page) => page.locator('[data-grid-item]:visible');
const openFilters = async (page: Page) => isMobile(page) && (await page.locator('[data-filters-open]').click());
const closeFilters = async (page: Page) => isMobile(page) && (await page.locator('.filters__apply').click());

test('muestra el catálogo completo con precios "desde"', async ({ page }) => {
  await page.goto('catalogo/');
  await expect(visibleCards(page)).toHaveCount(18);
  await expect(page.locator('[data-result-count]')).toHaveText('18 piezas');
  await expect(page.locator('[data-grid-item="vestido-aurora"] .price')).toContainText('Desde');
  await expect(page.locator('[data-grid-item="vestido-aurora"] .price__now')).toHaveText('$11,500 MXN');
  await expect(page.locator('.tag--sale')).toHaveCount(4);
  // El filtro de talla y disponibilidad no aplica a piezas a la medida
  await expect(page.locator('input[name="talla"]')).toHaveCount(0);
});

test('busca piezas desde el encabezado y sin resultados', async ({ page }) => {
  await page.goto('');
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await page.locator('#drawer-search').fill('trench');
    await page.locator('#drawer-search').press('Enter');
  } else {
    await page.getByRole('button', { name: 'Buscar piezas' }).click();
    await page.locator('#header-search').fill('trench');
    await page.locator('#header-search').press('Enter');
  }
  await expect(page).toHaveURL(/catalogo\/\?q=trench/);
  await expect(visibleCards(page)).toHaveCount(1);
  // Ignora acentos y busca por tela
  await page.goto('catalogo/?q=terciopelo');
  await expect(page.locator('[data-grid-item="vestido-aurora"]')).toBeVisible();
  await page.goto('catalogo/?q=vestidos de coctel');
  await expect(visibleCards(page)).toHaveCount(3);
  await page.goto('catalogo/?q=zzzz');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await expect(page.locator('[data-empty]')).toContainText('zzzz');
  await page.locator('[data-empty]').getByRole('link', { name: 'Ver todo el catálogo' }).click();
  await expect(visibleCards(page)).toHaveCount(18);
});

test('combina y restablece filtros', async ({ page }) => {
  await page.goto('catalogo/');
  await openFilters(page);
  await page.locator('label.check:has(input[value="blusas"])').click();
  await page.locator('label.check:has(input[name="oferta"])').click();
  await closeFilters(page);
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(page).toHaveURL(/cat=blusas/);
  // Tela + precio máximo (filtra por precio "desde")
  await page.goto('catalogo/?color=lana-negra');
  await expect(visibleCards(page)).toHaveCount(4);
  await page.goto('catalogo/?color=lana-negra&max=6000');
  await expect(visibleCards(page)).toHaveCount(1);
  await expect(page.locator('.active-chip')).toHaveCount(2);
  await page.locator('.active-chip').first().click();
  await expect(visibleCards(page)).toHaveCount(5);
  await openFilters(page);
  await page.locator('[data-filters-form] [data-filters-reset]').click();
  await closeFilters(page);
  await expect(visibleCards(page)).toHaveCount(18);
});

test('ordena por precio y alfabéticamente', async ({ page }) => {
  await page.goto('catalogo/');
  const prices = async () => (await visibleCards(page).locator('.price__now').allTextContents()).map((t) => Number(t.replace(/[^\d.]/g, '')));
  await page.locator('[data-sort]').selectOption('price-asc');
  const asc = await prices();
  expect(asc).toEqual([...asc].sort((a, b) => a - b));
  await page.locator('[data-sort]').selectOption('price-desc');
  const desc = await prices();
  expect(desc).toEqual([...desc].sort((a, b) => b - a));
  await page.locator('[data-sort]').selectOption('name');
  const names = await visibleCards(page).locator('.card__title').allTextContents();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es')));
  await expect(page).toHaveURL(/orden=name/);
});
