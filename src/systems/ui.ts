import Phaser from 'phaser';

/** Retours sonores des boutons et raccourci d'aide global (H). */
let clickHook: (() => void) | null = null;

export function setClickHook(hook: () => void): void { clickHook = hook; }
function audioClick(): void { clickHook?.(); }

export function installDomClickAudio(game: Phaser.Game): void {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest('.ui-btn, .ui-card, .ui-link')) audioClick();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'h' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    const layer = document.getElementById('ui-layer');
    if (!layer?.dataset.screen || layer.dataset.screen === 'help') return;
    const active = game.scene.getScenes(true).find((scene) => !['TitleScene', 'HelpScene', 'PauseScene'].includes(scene.scene.key));
    if (!active) return;
    event.preventDefault();
    const data = active.sys.settings.data ?? {};
    game.scene.start('HelpScene', { returnTo: active.scene.key, returnData: data });
  });
}
