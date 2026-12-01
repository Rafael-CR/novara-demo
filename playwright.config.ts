import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de aceptación sobre el build de la DEMO publicado bajo /novara-demo/
 * (igual que en GitHub Pages). Ejecuta: npm run test:e2e
 */
const PORT = 4322;
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}/novara-demo/`,
    trace: 'retain-on-failure',
    locale: 'es-MX',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build:demo && npx astro preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/novara-demo/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { BASE: '/novara-demo', PUBLIC_STORE_ENV: 'demo' },
  },
});
