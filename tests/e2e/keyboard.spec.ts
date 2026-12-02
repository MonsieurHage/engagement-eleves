import { expect, test } from '@playwright/test';
import { clickMatching, errorsFrom, go, openScreen, ready, waitScreen } from './helpers';

test('H ouvre les règles depuis une mission et conserve le retour', async ({ page }) => {
  await ready(page);
  await openScreen(page, 'MissionSelectScene', 'missions');
  await page.keyboard.press('h');
  await waitScreen(page, 'help');
  await clickMatching(page, /Retour/);
  await waitScreen(page, 'missions');
});

test('Échap ouvre la pause depuis l’environnement', async ({ page }) => {
  await ready(page);
  await openScreen(page, 'RoomScene', 'world', { room: 'ulis' });
  await page.keyboard.press('Escape');
  await waitScreen(page, 'pause');
  await clickMatching(page, /Reprendre l’exploration/);
  await waitScreen(page, 'world');
});

test('flèches et ZQSD déplacent réellement l’enseignant', async ({ page }) => {
  const errors = errorsFrom(page);
  await ready(page);
  await openScreen(page, 'RoomScene', 'world', { room: 'classe' });
  await page.locator('canvas').click({ position: { x: 8, y: 8 } });
  const read = (): Promise<number> => page.evaluate(() => {
    const scene = (window as unknown as {
      __ENGAGEMENT__: { game: { scene: { getScene(key: string): { player: { x: number } } } } };
    }).__ENGAGEMENT__.game.scene.getScene('RoomScene');
    return scene.player.x;
  });
  const start = await read();
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(420);
  await page.keyboard.up('ArrowRight');
  const afterArrow = await read();
  expect(afterArrow).toBeGreaterThan(start + 8);
  await page.keyboard.down('q');
  await page.waitForTimeout(420);
  await page.keyboard.up('q');
  const afterZqsd = await read();
  expect(afterZqsd).toBeLessThan(afterArrow - 8);
  expect(errors).toEqual([]);
});

test('la touche E ouvre la fiche depuis la plaque murale de la salle ULIS', async ({ page }) => {
  const errors = errorsFrom(page);
  await ready(page);
  await openScreen(page, 'RoomScene', 'world', { room: 'ulis' });
  await page.locator('canvas').click({ position: { x: 8, y: 8 } });
  await page.evaluate(() => {
    const scene = (window as unknown as {
      __ENGAGEMENT__: { game: { scene: { getScene(key: string): { player: { setPosition(x: number, y: number): void; body: { reset(x: number, y: number): void } } } } } };
    }).__ENGAGEMENT__.game.scene.getScene('RoomScene');
    scene.player.setPosition(460, 212);
    scene.player.body.reset(460, 212);
  });
  await expect(page.locator('#room-prompt')).toContainText('Fiche de la salle ULIS');
  await page.keyboard.down('e');
  await page.waitForTimeout(140);
  await page.keyboard.up('e');
  await waitScreen(page, 'room-definition');
  await expect(page.locator('#ui-layer')).toContainText('Ce que cette salle n’est pas');
  await expect(page.locator('#ui-layer')).toContainText('PPS');
  expect(errors).toEqual([]);
});

test('le plein écran est demandé depuis les paramètres sans casser le jeu', async ({ page }) => {
  await ready(page);
  await openScreen(page, 'SettingsScene', 'settings');
  await page.evaluate(() => {
    const root = document.documentElement as HTMLElement & { __fullscreenCalls?: number };
    root.__fullscreenCalls = 0;
    root.requestFullscreen = async () => { root.__fullscreenCalls = (root.__fullscreenCalls ?? 0) + 1; };
  });
  await clickMatching(page, /Plein écran/);
  const calls = await page.evaluate(() => (document.documentElement as HTMLElement & { __fullscreenCalls?: number }).__fullscreenCalls ?? 0);
  expect(calls).toBeGreaterThanOrEqual(1);
  await expect(page.locator('#ui-layer')).toHaveAttribute('data-screen', 'settings');
});

test('tous les liens externes s’ouvrent en toute sécurité', async ({ page }) => {
  await ready(page);
  await go(page, 'LibraryScene', { returnTo: 'TitleScene' });
  await waitScreen(page, 'library');
  const links = page.locator('#ui-layer a[href]');
  await expect(links.first()).toBeVisible();
  const report = await links.evaluateAll((nodes) => nodes.map((node) => ({
    href: node.getAttribute('href') ?? '',
    target: node.getAttribute('target'),
    rel: node.getAttribute('rel') ?? '',
  })));
  expect(report.length).toBeGreaterThan(3);
  for (const link of report) {
    expect(link.href).toMatch(/^https?:\/\//);
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
    expect(link.rel).toContain('noreferrer');
  }
});
