import { expect, test } from '@playwright/test';
import { errorsFrom, ready } from './helpers';

test('le jeu démarre en français, sans ressource manquante ni erreur', async ({ page }) => {
  const errors = errorsFrom(page);
  await ready(page);
  await expect(page).toHaveTitle(/ENGAGEMENT DES ÉLÈVES/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  const rendering = await page.locator('canvas').evaluate((canvas) => getComputedStyle(canvas).imageRendering);
  expect(rendering).toContain('pixelated');
  const report = await page.evaluate(() => {
    const api = (window as unknown as {
      __ENGAGEMENT__: {
        data(): { students: unknown[]; situations: unknown[]; modules: unknown[]; tools: unknown[]; references: unknown[] };
        game: { registry: { get(key: string): unknown } };
      };
    }).__ENGAGEMENT__;
    const data = api.data();
    return {
      counts: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value.length])),
      missing: api.game.registry.get('missingAssets') as string[] | undefined,
    };
  });
  expect(report.counts).toMatchObject({ students: 20, situations: 18, modules: 8, tools: 15, references: 25, dialogues: 20, neuromyths: 9, rooms: 7 });
  expect(report.missing ?? []).toEqual([]);
  await expect(page.locator('#ui-layer')).toHaveAttribute('data-screen', 'title');
  expect(errors).toEqual([]);
});

test('la page est une PWA installable sans compte', async ({ page }) => {
  await ready(page);
  const manifest = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifest).toBeTruthy();
  await expect(page.getByRole('button', { name: /Commencer/ })).toBeVisible();
  await expect(page.getByText(/Aucun compte/)).toHaveCount(0);
});
