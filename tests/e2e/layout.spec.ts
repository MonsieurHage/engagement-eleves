import { expect, test } from '@playwright/test';
import { assertGeometry, errorsFrom, openScreen, ready } from './helpers';

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

test('canvas et couche DOM restent alignés aux trois résolutions cibles', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await ready(page);
    const measures = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')!;
      const layer = document.getElementById('ui-layer')!;
      const c = canvas.getBoundingClientRect();
      const u = layer.getBoundingClientRect();
      return {
        internal: { width: canvas.width, height: canvas.height },
        canvas: { x: c.x, y: c.y, width: c.width, height: c.height },
        ui: { x: u.x, y: u.y, width: u.width, height: u.height },
      };
    });
    expect(measures.internal).toEqual({ width: 1280, height: 720 });
    expect(measures.canvas.width / measures.canvas.height).toBeCloseTo(1280 / 720, 2);
    expect(measures.ui.width).toBeCloseTo(measures.canvas.width, 1);
    expect(measures.ui.height).toBeCloseTo(measures.canvas.height, 1);
    expect(Math.abs(measures.ui.x - measures.canvas.x)).toBeLessThan(2);
    expect(Math.abs(measures.ui.y - measures.canvas.y)).toBeLessThan(2);
    expect(measures.canvas.width).toBeLessThanOrEqual(viewport.width);
    expect(measures.canvas.height).toBeLessThanOrEqual(viewport.height);
  }
});

test('aucun chevauchement ni débordement sur les écrans principaux', async ({ page }) => {
  const errors = errorsFrom(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await ready(page);
  const screens: [string, string, object][] = [
    ['TitleScene', 'title', {}],
    ['MissionSelectScene', 'missions', {}],
    ['MissionScene', 'mission', { situationId: 'sit01' }],
    ['StudentDetailScene', 'student-detail', { studentId: 'stu01' }],
    ['DialogueScene', 'dialogue', { studentId: 'stu01' }],
    ['NeuroScene', 'neuro', {}],
    ['ModuleScene', 'module', { moduleId: 'neu2' }],
    ['NeuromythScene', 'neuromyth', {}],
    ['RewardScene', 'rewards', {}],
    ['ToolsScene', 'tools', { returnTo: 'TitleScene' }],
    ['LibraryScene', 'library', {}],
    ['BilanScene', 'bilan', {}],
    ['HelpScene', 'help', {}],
    ['SettingsScene', 'settings', {}],
    ['CreditsScene', 'credits', {}],
    ['RoomDefinitionScene', 'room-definition', { room: 'ulis' }],
  ];
  for (const [scene, screen, payload] of screens) {
    await openScreen(page, scene, screen, payload);
    await assertGeometry(page);
  }
  expect(errors).toEqual([]);
});

test('la taille du texte peut être agrandie sans provoquer de chevauchement', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => {
    const api = (window as unknown as { __ENGAGEMENT__: { state(): { settings: { textScale: number } } } }).__ENGAGEMENT__;
    api.state().settings.textScale = 1.3;
  });
  await openScreen(page, 'MissionSelectScene', 'missions');
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--ui-scale', '1.3');
  });
  await assertGeometry(page);
  const proseSize = await page.locator('#ui-layer .ui-muted').first().evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  expect(proseSize).toBeGreaterThan(16);
});
