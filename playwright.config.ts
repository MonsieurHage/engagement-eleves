import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Les tests s'exécutent sur le build réel, service worker compris.
 * Les commandes appellent directement les binaires Node pour rester compatibles
 * avec les environnements où le script npm.ps1 est bloqué par la stratégie d'exécution.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 180_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    ...devices['Desktop Chrome'],
    viewport: { width: 1280, height: 720 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: [
      'node tools/validate-data.mjs',
      'node tools/copy-assets.mjs',
      'node node_modules/typescript/bin/tsc --noEmit',
      'node node_modules/vite/bin/vite.js build',
      'node tools/generate-sw.mjs',
      `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${PORT}`,
    ].join(' && '),
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
