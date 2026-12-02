import type { Settings } from '../interfaces/types';

/** Les textes pédagogiques restent des éléments DOM net : jamais pixellisés. */
export function applyAccessibility(settings: Settings): void {
  const root = document.documentElement;
  root.style.setProperty('--ui-scale', String(settings.textScale));
  root.classList.toggle('reduce-motion', settings.reducedMotion);
  root.classList.toggle('high-contrast', false);
  document.body.style.fontSize = `${Math.round(18 * settings.textScale)}px`;
}

export async function toggleFullscreen(enable: boolean): Promise<void> {
  try {
    if (enable && !document.fullscreenElement) await document.documentElement.requestFullscreen();
    else if (!enable && document.fullscreenElement) await document.exitFullscreen();
  } catch {
    // Le plein écran peut être refusé par le navigateur : le jeu reste jouable.
  }
}
