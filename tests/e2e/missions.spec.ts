import { expect, test, type Page } from '@playwright/test';
import { clickMatching, clickText, errorsFrom, ready, waitScreen } from './helpers';

async function clickRepeated(page: Page, label: string, maximum = 8): Promise<void> {
  for (let i = 0; i < maximum; i += 1) {
    const button = page.locator('#ui-layer').getByRole('button', { name: label, exact: true });
    if (await button.count() === 0) return;
    await button.click();
  }
  throw new Error(`Bouton « ${label} » toujours présent après ${maximum} clics.`);
}

async function playMission(page: Page, id: string): Promise<void> {
  await page.evaluate((situationId) => {
    (window as unknown as { __ENGAGEMENT__: { go(scene: string, payload?: object): void } })
      .__ENGAGEMENT__.go('MissionScene', { situationId, from: 'MissionSelectScene' });
  }, id);
  await waitScreen(page, 'mission');
  await clickText(page, 'Observer la situation');

  const facts = page.locator('#ui-layer .ui-btn--choice');
  await expect(facts.nth(0)).toBeVisible();
  await facts.nth(0).click();
  await page.locator('#ui-layer .ui-btn--choice').nth(1).click();
  await clickText(page, 'Continuer vers le dialogue');

  await clickRepeated(page, 'Poursuivre l’échange');
  await clickText(page, 'Continuer vers les hypothèses');

  await page.locator('#ui-layer .ui-btn--choice').first().click();
  await clickText(page, 'Continuer vers le choix d’intervention');

  await page.locator('#ui-layer').getByRole('button', { name: 'Choisir cette intervention' }).first().click();
  await clickText(page, 'Mettre en œuvre l’intervention choisie');

  await clickRepeated(page, 'Continuer la mise en œuvre');
  await clickText(page, 'Observer les conséquences');
  await clickText(page, 'Envisager un ajustement');

  await page.locator('#ui-layer').getByRole('button', { name: 'Choisir cet ajustement' }).first().click();
  await clickText(page, 'Continuer vers l’apport scientifique');
  await clickText(page, 'Continuer vers la transposition');
  await clickMatching(page, /Enregistrer et afficher le débriefing/);
  await waitScreen(page, 'debrief');
}

test.describe('parcours complet des dix-huit situations', () => {
  test('situations 1 à 6 : observation, décision, ajustement, débriefing', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = errorsFrom(page);
    await ready(page);
    for (let n = 1; n <= 6; n += 1) {
      const id = `sit${String(n).padStart(2, '0')}`;
      const before = await page.evaluate(() => (window as unknown as {
        __ENGAGEMENT__: { snapshot(): { completed: number; decisions: number } };
      }).__ENGAGEMENT__.snapshot());
      await playMission(page, id);
      const after = await page.evaluate(() => (window as unknown as {
        __ENGAGEMENT__: { snapshot(): { completed: number; decisions: number } };
      }).__ENGAGEMENT__.snapshot());
      expect(after.completed).toBe(before.completed + 1);
      expect(after.decisions).toBe(before.decisions + 1);
      await expect(page.locator('#ui-layer')).toHaveAttribute('data-screen', 'debrief');
    }
    expect(errors).toEqual([]);
  });

  test('situations 7 à 12 : aucune limite de temps ni sanction', async ({ page }) => {
    test.setTimeout(300_000);
    await ready(page);
    for (let n = 7; n <= 12; n += 1) await playMission(page, `sit${String(n).padStart(2, '0')}`);
    const state = await page.evaluate(() => (window as unknown as {
      __ENGAGEMENT__: { state(): { completedSituations: string[] } };
    }).__ENGAGEMENT__.state());
    expect(state.completedSituations).toHaveLength(6);
    await expect(page.getByText(/sans score ni classement/)).toBeVisible();
  });

  test('situations 13 à 18 : sauvegarde conservée après rechargement', async ({ page }) => {
    test.setTimeout(300_000);
    await ready(page);
    for (let n = 13; n <= 18; n += 1) await playMission(page, `sit${String(n).padStart(2, '0')}`);
    await page.reload();
    await page.waitForFunction(() => Boolean((window as unknown as { __ENGAGEMENT__?: { ready: boolean } }).__ENGAGEMENT__?.ready));
    const state = await page.evaluate(() => (window as unknown as {
      __ENGAGEMENT__: { state(): { completedSituations: string[]; situationRecords: { decisions: unknown[] }[] } };
    }).__ENGAGEMENT__.state());
    expect(state.completedSituations).toHaveLength(6);
    expect(state.situationRecords.reduce((sum, r) => sum + r.decisions.length, 0)).toBe(6);
  });
});
