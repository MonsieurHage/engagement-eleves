import { expect, type Page } from '@playwright/test';

interface Api {
  ready: boolean;
  go(scene: string, payload?: object): void;
  snapshot(): { scene: string; screen: string; completed: number; decisions: number; modules: number };
  state(): { completedSituations: string[]; situationRecords: { id: string; decisions: unknown[] }[] };
  data(): { situations: { id: string }[]; students: unknown[]; modules: unknown[]; tools: unknown[]; references: unknown[] };
}

export async function ready(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => Boolean((window as unknown as { __ENGAGEMENT__?: Api }).__ENGAGEMENT__?.ready));
  await page.waitForFunction(() => (window as unknown as { __ENGAGEMENT__: Api }).__ENGAGEMENT__.snapshot().scene === 'TitleScene');
}

export async function go(page: Page, scene: string, payload: object = {}): Promise<void> {
  await page.evaluate(({ scene, payload }) => {
    (window as unknown as { __ENGAGEMENT__: Api }).__ENGAGEMENT__.go(scene, payload);
  }, { scene, payload });
}

export async function waitScreen(page: Page, screen: string): Promise<void> {
  await page.waitForFunction(
    (wanted) => document.getElementById('ui-layer')?.dataset.screen === wanted,
    screen,
    { timeout: 15_000 },
  );
}

export async function openScreen(page: Page, scene: string, screen: string, payload: object = {}): Promise<void> {
  await go(page, scene, payload);
  await waitScreen(page, screen);
}

/** Contrôle géométrique : aucun élément visible ne sort du cadre, aucun contrôle ne chevauche un autre. */
export async function assertGeometry(page: Page): Promise<void> {
  const report = await page.evaluate(() => {
    const layer = document.getElementById('ui-layer');
    if (!layer) return { problems: ['couche UI absente'] };
    const root = layer.firstElementChild as HTMLElement | null;
    if (!root) return { problems: ['écran UI absent'] };
    const box = root.getBoundingClientRect();
    const problems: string[] = [];

    const visibleRect = (node: HTMLElement): { left: number; right: number; top: number; bottom: number } => {
      let { left, right, top, bottom } = node.getBoundingClientRect();
      for (let parent = node.parentElement; parent && parent !== root; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (!/auto|scroll|hidden|clip/.test(`${style.overflowX} ${style.overflowY}`)) continue;
        const clip = parent.getBoundingClientRect();
        left = Math.max(left, clip.left);
        right = Math.min(right, clip.right);
        top = Math.max(top, clip.top);
        bottom = Math.min(bottom, clip.bottom);
      }
      return { left, right, top, bottom };
    };

    const controls = [...root.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], .ui-card')]
      .map((node) => ({ node, rect: visibleRect(node) }))
      .filter(({ rect }) => rect.right > rect.left + 1 && rect.bottom > rect.top + 1);

    for (const { node, rect } of controls) {
      if (rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1) {
        problems.push(`${node.tagName}.${node.className} hors cadre (${Math.round(rect.left)},${Math.round(rect.top)},${Math.round(rect.right)},${Math.round(rect.bottom)})`);
      }
      if (node.scrollWidth > node.clientWidth + 2 && getComputedStyle(node).overflowX === 'hidden') {
        problems.push(`${node.tagName}.${node.className} texte tronqué`);
      }
    }
    for (let i = 0; i < controls.length; i += 1) {
      for (let j = i + 1; j < controls.length; j += 1) {
        const a = controls[i];
        const b = controls[j];
        if (a.node.contains(b.node) || b.node.contains(a.node)) continue;
        const overlapX = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const overlapY = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (overlapX > 2 && overlapY > 2) {
          problems.push(`chevauchement ${a.node.tagName} / ${b.node.tagName} (${Math.round(overlapX)}×${Math.round(overlapY)} px)`);
        }
      }
    }
    return { problems: [...new Set(problems)].slice(0, 20) };
  });
  expect(report.problems).toEqual([]);
}

export async function clickText(page: Page, label: string): Promise<void> {
  const button = page.locator('#ui-layer').getByRole('button', { name: label, exact: true });
  await expect(button).toBeVisible();
  await button.click();
}

export async function clickMatching(page: Page, pattern: RegExp): Promise<void> {
  const button = page.locator('#ui-layer').getByRole('button', { name: pattern }).first();
  await expect(button).toBeVisible();
  await button.click();
}

export function errorsFrom(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  return errors;
}
