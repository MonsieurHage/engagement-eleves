import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/pixelify-sans/400.css';
import './ui/styles.css';

import Phaser from 'phaser';
import { loadGameData } from './data/loader';
import { createContext, getContext } from './systems/context';
import { createInitialState, ensureRecords } from './simulation/engine';
import { lastProfileId, loadState, normalizeSettings, rememberProfile } from './storage/save';
import { applyAccessibility } from './systems/accessibility';
import { installDomClickAudio } from './systems/ui';
import { mountGlobalNav } from './ui/dom';

import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { ProfileScene } from './scenes/ProfileScene';
import { LoadScene } from './scenes/LoadScene';
import { RoomScene } from './scenes/RoomScene';
import { RoomDefinitionScene } from './scenes/RoomDefinitionScene';
import { MissionScene } from './scenes/MissionScene';
import { DebriefScene } from './scenes/DebriefScene';
import { MissionSelectScene } from './scenes/MissionSelectScene';
import { GalleryScene } from './scenes/GalleryScene';
import { StudentDetailScene } from './scenes/StudentDetailScene';
import { DialogueScene } from './scenes/DialogueScene';
import { NeuroScene } from './scenes/NeuroScene';
import { ModuleScene } from './scenes/ModuleScene';
import { NeuromythScene } from './scenes/NeuromythScene';
import { RewardScene } from './scenes/RewardScene';
import { ToolsScene } from './scenes/ToolsScene';
import { LibraryScene } from './scenes/LibraryScene';
import { BilanScene } from './scenes/BilanScene';
import { HelpScene } from './scenes/HelpScene';
import { SettingsScene } from './scenes/SettingsScene';
import { PauseScene } from './scenes/PauseScene';
import { CreditsScene } from './scenes/CreditsScene';

import type { GameData, SaveState } from './interfaces/types';

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;

interface DebugApi {
  ready: boolean;
  game: Phaser.Game;
  go(scene: string, payload?: object): void;
  state(): SaveState;
  data(): GameData;
  snapshot(): {
    scene: string;
    screen: string;
    completed: number;
    decisions: number;
    modules: number;
    canvas: { width: number; height: number; ratio: number };
    hud: boolean;
  };
}

declare global {
  interface Window { __ENGAGEMENT__?: DebugApi }
}

/** Le canvas reste du pixel art entier ; toute l'interface textuelle est mise à l'échelle en DOM net. */
function installResponsiveLayout(canvas: HTMLCanvasElement): void {
  const root = document.documentElement;
  const apply = (): void => {
    const hudHeight = document.body.classList.contains('has-hud')
      ? Math.min(92, Math.max(64, window.innerHeight * 0.09))
      : 0;
    const navHeight = document.body.classList.contains('has-global-nav')
      ? Math.min(64, Math.max(48, window.innerHeight * 0.07))
      : 0;
    const availableWidth = Math.max(320, window.innerWidth - 20);
    const availableHeight = Math.max(240, window.innerHeight - navHeight - hudHeight - 20);
    const zoom = Math.min(availableWidth / LOGICAL_WIDTH, availableHeight / LOGICAL_HEIGHT);
    const width = Math.round(LOGICAL_WIDTH * zoom);
    const height = Math.round(LOGICAL_HEIGHT * zoom);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    root.style.setProperty('--canvas-w', `${width}px`);
    root.style.setProperty('--canvas-h', `${height}px`);
    root.style.setProperty('--ui-zoom', String(Math.max(0.75, zoom)));
  };
  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
  new ResizeObserver(apply).observe(document.body);
  new MutationObserver(apply).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  apply();
}

/** H est disponible partout, y compris sur les écrans entièrement DOM. */
function installGlobalShortcuts(game: Phaser.Game): void {
  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'h' || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    const scenes = game.scene.getScenes(true);
    const active = scenes[scenes.length - 1];
    if (!active || active.scene.key === 'HelpScene') return;
    event.preventDefault();
    const data = active.scene.settings.data as object | undefined;
    game.scene.start('HelpScene', { returnTo: active.scene.key, returnData: data ?? {} });
  });
}

async function boot(): Promise<void> {
  const message = document.getElementById('boot-message');
  const data = await loadGameData((text, ratio) => {
    if (message) message.textContent = `${text} ${Math.round(ratio * 100)} %`;
  });

  const previousProfile = lastProfileId();
  let state = createInitialState(previousProfile ? { id: previousProfile } : undefined);
  const saved = await loadState(state.profileId);
  if (saved) state = saved;
  rememberProfile(state.profileId);
  state.settings = normalizeSettings(state.settings);
  ensureRecords(state, data);
  applyAccessibility(state.settings);
  createContext(data, state, async () => {
    const current = getContext().state;
    rememberProfile(current.profileId);
    const storage = await import('./storage/save');
    await storage.saveState(current);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#0a1018',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.NONE,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [
      BootScene, TitleScene, ProfileScene, LoadScene, RoomScene, RoomDefinitionScene, MissionScene,
      DebriefScene, MissionSelectScene, GalleryScene, StudentDetailScene, DialogueScene,
      NeuroScene, ModuleScene, NeuromythScene, RewardScene, ToolsScene, LibraryScene,
      BilanScene, HelpScene, SettingsScene, PauseScene, CreditsScene,
    ],
  });

  mountGlobalNav();
  installDomClickAudio(game);
  installGlobalShortcuts(game);
  const canvas = game.canvas;
  if (canvas) installResponsiveLayout(canvas);
  message?.remove();

  window.__ENGAGEMENT__ = {
    ready: true,
    game,
    go(scene, payload) {
      const scenes = game.scene.getScenes(true);
      const current = scenes[scenes.length - 1];
      if (current) current.scene.start(scene, payload);
      else game.scene.start(scene, payload);
    },
    state: () => getContext().state,
    data: () => getContext().data,
    snapshot: () => {
      const scenes = game.scene.getScenes(true);
      const active = scenes[scenes.length - 1];
      const layer = document.getElementById('ui-layer');
      const rect = canvas.getBoundingClientRect();
      const current = getContext().state;
      return {
        scene: active?.scene.key ?? '',
        screen: layer?.dataset.screen ?? '',
        completed: current.completedSituations.length,
        decisions: current.situationRecords.reduce((sum, r) => sum + r.decisions.length, 0),
        modules: current.modulesDone.length,
        canvas: { width: Math.round(rect.width), height: Math.round(rect.height), ratio: rect.width / rect.height },
        hud: document.body.classList.contains('has-hud'),
      };
    },
  };

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { void navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
  }
}

void boot().catch((error: unknown) => {
  const message = document.getElementById('boot-message');
  if (message) {
    message.textContent = error instanceof Error
      ? `Chargement impossible : ${error.message}`
      : 'Chargement impossible : ressources manquantes.';
    message.classList.add('ui-red');
  }
  console.error('[ENGAGEMENT] démarrage', error);
});
