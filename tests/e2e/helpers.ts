import { expect, type Page } from '@playwright/test';

export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1200) < 1024;

/** Selecciona color y talla en la ficha de producto y agrega al carrito. */
export async function addVariant(page: Page, color: string, size: string, qty = 1) {
  await page.locator(`.color-pick:has(input[value="${color}"])`).click();
  await page.locator(`.size-pick:has(input[value="${size}"])`).click();
  await page.locator('#pdp-qty').fill(String(qty));
  await page.locator('#pdp-qty').blur();
  await page.locator('[data-add-to-cart]').click();
  await expect(page.locator('#minicart')).toBeVisible();
  await page.locator('#minicart [data-close-dialog]').first().click();
}

export async function cartCount(page: Page) {
  return Number((await page.locator('[data-cart-count]').first().textContent()) ?? '0');
}

export async function setPackage(page: Page, pkg: 1 | 2) {
  await page.locator(`.pkg-switch__opt:has(input[value="${pkg}"])`).click();
  await expect(page.locator('html')).toHaveAttribute('data-package', String(pkg));
}
