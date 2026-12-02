import { expect, test } from '@playwright/test';
import { clickText, errorsFrom, go, openScreen, ready, waitScreen } from './helpers';

test('tous les écrans transversaux s’ouvrent et reviennent au menu', async ({ page }) => {
  const errors = errorsFrom(page);
  await ready(page);
  const screens: [string, string, object][] = [
    ['MissionSelectScene', 'missions', {}],
    ['GalleryScene', 'gallery', {}],
    ['StudentDetailScene', 'student-detail', { studentId: 'stu01' }],
    ['DialogueScene', 'dialogue', { studentId: 'stu01', returnTo: 'TitleScene' }],
    ['NeuroScene', 'neuro', {}],
    ['ModuleScene', 'module', { moduleId: 'neu1', returnTo: 'TitleScene' }],
    ['NeuromythScene', 'neuromyth', {}],
    ['RewardScene', 'rewards', {}],
    ['ToolsScene', 'tools', { returnTo: 'TitleScene' }],
    ['LibraryScene', 'library', {}],
    ['BilanScene', 'bilan', {}],
    ['HelpScene', 'help', { returnTo: 'TitleScene' }],
    ['SettingsScene', 'settings', { returnTo: 'TitleScene' }],
    ['PauseScene', 'pause', {}],
    ['CreditsScene', 'credits', {}],
    ['RoomDefinitionScene', 'room-definition', { room: 'ulis' }],
    ['RoomScene', 'world', { room: 'ulis' }],
  ];
  for (const [scene, screen, payload] of screens) {
    await openScreen(page, scene, screen, payload);
    await expect(page.locator('#ui-layer')).toHaveAttribute('data-screen', screen);
  }
  await go(page, 'PauseScene');
  await waitScreen(page, 'pause');
  await clickText(page, 'Retour au menu');
  await waitScreen(page, 'title');
  expect(errors).toEqual([]);
});

test('la navigation principale reste accessible sur chaque fenêtre', async ({ page }) => {
  const errors = errorsFrom(page);
  await ready(page);
  const screens: [string, string, object][] = [
    ['TitleScene', 'title', {}],
    ['MissionSelectScene', 'missions', {}],
    ['MissionScene', 'mission', { situationId: 'sit01' }],
    ['DialogueScene', 'dialogue', { studentId: 'stu01', returnTo: 'TitleScene' }],
    ['NeuroScene', 'neuro', {}],
    ['ModuleScene', 'module', { moduleId: 'neu1', returnTo: 'TitleScene' }],
    ['ToolsScene', 'tools', { returnTo: 'TitleScene' }],
    ['LibraryScene', 'library', { returnTo: 'TitleScene' }],
    ['BilanScene', 'bilan', {}],
    ['HelpScene', 'help', { returnTo: 'TitleScene' }],
    ['SettingsScene', 'settings', { returnTo: 'TitleScene' }],
    ['PauseScene', 'pause', {}],
    ['CreditsScene', 'credits', {}],
    ['RoomDefinitionScene', 'room-definition', { room: 'ulis' }],
    ['RoomScene', 'world', { room: 'ulis' }],
  ];
  for (const [scene, screen, payload] of screens) {
    await openScreen(page, scene, screen, payload);
    const nav = page.locator('#global-nav');
    await expect(nav).toBeVisible();
    await expect(nav.locator('button')).toHaveCount(9);
    const gap = await page.evaluate(() => {
      const bar = document.getElementById('global-nav')!.getBoundingClientRect();
      const content = document.querySelector('#ui-layer .ui-screen')?.getBoundingClientRect();
      return content ? content.top - bar.bottom : 1;
    });
    expect(gap).toBeGreaterThanOrEqual(-1);
  }
  await openScreen(page, 'DialogueScene', 'dialogue', { studentId: 'stu01', returnTo: 'TitleScene' });
  await page.locator('#global-nav [data-nav="missions"]').click();
  await waitScreen(page, 'missions');
  expect(errors).toEqual([]);
});

test('la fiche de la salle ULIS expose sa définition et revient à la salle', async ({ page }) => {
  const errors = errorsFrom(page);
  await ready(page);
  await openScreen(page, 'RoomScene', 'world', { room: 'ulis' });
  await page.locator('#world-hud').getByRole('button', { name: 'Définition' }).click();
  await waitScreen(page, 'room-definition');
  const fiche = page.locator('#ui-layer');
  await expect(fiche).toContainText('Ce que cette salle n’est pas');
  await expect(fiche).toContainText('classe de référence');
  await expect(fiche).toContainText('PPS');
  await expect(fiche).toContainText('MDPH');
  await clickText(page, 'Revenir à la salle');
  await waitScreen(page, 'world');
  expect(errors).toEqual([]);
});

test('les élèves sont assis à leur table dans chaque salle', async ({ page }) => {
  const errors = errorsFrom(page);
  await ready(page);
  for (const room of ['ulis', 'classe', 'techno', 'professeurs', 'neuro', 'bibliotheque']) {
    await openScreen(page, 'RoomScene', 'world', { room });
    const report = await page.evaluate((wantedRoom) => {
      const api = (window as unknown as {
        __ENGAGEMENT__: {
          game: { scene: { getScene(key: string): unknown } };
          data(): { manifest: { seats: Record<string, [number, number][]> } };
        };
      }).__ENGAGEMENT__;
      const scene = api.game.scene.getScene('RoomScene') as {
        npcs: { sprite: { x: number; y: number; scaleX: number; texture: { key: string }; anims: { currentAnim?: { key: string } } } }[];
        cameras: { main: { zoom: number } };
      };
      return {
        seats: api.data().manifest.seats[wantedRoom] ?? [],
        zoom: scene.cameras.main.zoom,
        sprites: scene.npcs.map((npc) => ({
          x: npc.sprite.x, y: npc.sprite.y, scaleX: npc.sprite.scaleX,
          key: npc.sprite.texture.key, anim: npc.sprite.anims.currentAnim?.key ?? '',
        })),
      };
    }, room);
    expect(report.zoom).toBe(2);
    expect(report.sprites.length).toBe(report.seats.length);
    expect(report.sprites.length).toBeGreaterThan(0);
    for (const [i, sprite] of report.sprites.entries()) {
      expect(sprite.x).toBe(report.seats[i][0]);
      expect(sprite.y).toBe(report.seats[i][1] - 16);
      expect(sprite.scaleX).toBe(1);
      expect(sprite.key).toMatch(/^sprite:stu\d\d$/);
      expect(sprite.anim).toMatch(/:sit/);
    }
  }
  expect(errors).toEqual([]);
});

test('les huit modules et les quinze outils sont accessibles par bouton', async ({ page }) => {
  await ready(page);
  await go(page, 'NeuroScene');
  await waitScreen(page, 'neuro');
  await expect(page.locator('#ui-layer').getByRole('button', { name: 'Ouvrir le module' })).toHaveCount(8);
  await go(page, 'ToolsScene', { returnTo: 'TitleScene' });
  await waitScreen(page, 'tools');
  await expect(page.locator('#ui-layer').getByRole('button', { name: 'Ouvrir l’outil' })).toHaveCount(15);
});
