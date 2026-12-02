import type Phaser from 'phaser';
import { getState } from '../systems/context';

/**
 * Interface HTML/CSS entièrement séparée du rendu pixel art.
 * Le canvas ne dessine aucun texte pédagogique : dialogues, consignes, boutons,
 * contenus scientifiques et rétroactions sont des nœuds DOM accessibles.
 */

export interface ScreenContext<T = unknown> {
  scene: Phaser.Scene;
  data: T;
  go(key: string, payload?: object): void;
  refresh(): void;
}

type Cleanup = () => void;
type Renderer<T> = (root: HTMLElement, ctx: ScreenContext<T>) => void | Cleanup;

let layer: HTMLElement | null = null;
let cleanup: Cleanup | null = null;
let owner: Phaser.Scene | null = null;
let shutdownScene: Phaser.Scene | null = null;
let shutdownHandler: (() => void) | null = null;
let focusTrap: ((event: KeyboardEvent) => void) | null = null;
let previousFocus: HTMLElement | null = null;

type NavId = 'home' | 'missions' | 'neuro' | 'tools' | 'library' | 'bilan' | 'help' | 'settings' | 'pause';
const NAV: { id: NavId; label: string; scene: string }[] = [
  { id: 'home', label: 'Accueil', scene: 'TitleScene' },
  { id: 'missions', label: 'Missions', scene: 'MissionSelectScene' },
  { id: 'neuro', label: 'Neurosciences', scene: 'NeuroScene' },
  { id: 'tools', label: 'Outils', scene: 'ToolsScene' },
  { id: 'library', label: 'Bibliothèque', scene: 'LibraryScene' },
  { id: 'bilan', label: 'Bilan', scene: 'BilanScene' },
  { id: 'help', label: 'Règles', scene: 'HelpScene' },
  { id: 'settings', label: 'Paramètres', scene: 'SettingsScene' },
  { id: 'pause', label: 'Pause', scene: 'PauseScene' },
];
let navBar: HTMLElement | null = null;
let navScene: Phaser.Scene | null = null;

/**
 * Barre de navigation permanente : frère du canvas, jamais détruit par clearUi().
 * Chaque fenêtre garde ainsi ses accès principaux, y compris pendant un dialogue.
 */
export function mountGlobalNav(): HTMLElement {
  if (navBar?.isConnected) return navBar;
  navBar = document.createElement('nav');
  navBar.id = 'global-nav';
  navBar.setAttribute('aria-label', 'Navigation principale');
  for (const item of NAV) {
    const control = h('button', {
      class: 'ui-btn ui-btn--nav',
      text: item.label,
      on: { click: () => navigate(item.id) },
      attrs: { type: 'button', 'data-nav': item.id, 'aria-label': `Navigation : ${item.label}` },
    });
    navBar.append(control);
  }
  document.body.appendChild(navBar);
  document.body.classList.add('has-global-nav');
  return navBar;
}

function navigate(id: NavId): void {
  if (!navScene) return;
  const scenes = navScene.game.scene.getScenes(true);
  const active = scenes[scenes.length - 1] ?? navScene;
  const key = active.scene.key;
  const data = (active.scene.settings.data ?? {}) as Record<string, unknown>;
  const room = (data.room as string | undefined) ?? getState().currentRoom ?? 'ulis';
  const payloads: Record<NavId, object> = {
    home: {},
    missions: {},
    neuro: key === 'RoomScene' ? { returnTo: 'RoomScene' } : {},
    tools: { returnTo: key === 'RoomScene' ? 'RoomScene' : 'TitleScene', room },
    library: { returnTo: key === 'RoomScene' ? 'RoomScene' : 'TitleScene' },
    bilan: {},
    help: { returnTo: key, returnData: data },
    settings: { returnTo: key, returnData: data },
    pause: { room },
  };
  active.scene.start(NAV.find((item) => item.id === id)?.scene ?? 'TitleScene', payloads[id]);
}

function syncGlobalNav(scene: Phaser.Scene): void {
  const bar = mountGlobalNav();
  navScene = scene;
  const scenes = scene.game.scene.getScenes(true);
  const active = scenes[scenes.length - 1] ?? scene;
  const key = active.scene.key;
  for (const control of bar.querySelectorAll<HTMLButtonElement>('[data-nav]')) {
    const current = NAV.find((item) => item.id === control.dataset.nav)?.scene === key;
    control.classList.toggle('is-current', current);
    control.disabled = current;
    if (current) control.setAttribute('aria-current', 'page');
    else control.removeAttribute('aria-current');
  }
}

function focusRoots(): HTMLElement[] {
  return [layer, document.getElementById('global-nav')].filter((node): node is HTMLElement => Boolean(node));
}

export function mountUi(): HTMLElement {
  if (layer) return layer;
  layer = document.getElementById('ui-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'ui-layer';
    document.body.appendChild(layer);
  }
  return layer;
}

function teardown(): void {
  cleanup?.();
  cleanup = null;
  if (shutdownScene && shutdownHandler) shutdownScene.events.off('shutdown', shutdownHandler);
  shutdownScene = null;
  shutdownHandler = null;
  if (focusTrap) for (const root of focusRoots()) root.removeEventListener('keydown', focusTrap);
  focusTrap = null;
}

function hudLayer(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  let hud = document.getElementById('world-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'world-hud';
    document.body.appendChild(hud);
  }
  return hud;
}

export function clearUi(): void {
  owner = null;
  if (layer) {
    teardown();
    layer.replaceChildren();
    layer.removeAttribute('data-screen');
    layer.classList.remove('ui-layer--dialog');
  }
  const hud = document.getElementById('world-hud');
  if (hud) hud.replaceChildren();
  document.body.classList.remove('has-hud');
  const target = previousFocus;
  previousFocus = null;
  if (target?.isConnected) target.focus({ preventScroll: true });
}

function installOwner(scene: Phaser.Scene, modal: boolean): void {
  shutdownScene = scene;
  shutdownHandler = () => { if (owner === scene) clearUi(); };
  scene.events.once('shutdown', shutdownHandler);
  if (!modal || !layer) return;
  const roots = focusRoots();
  const focusable = (): HTMLElement[] => roots.flatMap((root) => Array.from(root.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]',
  ))).filter((node) => node.offsetParent !== null || node === document.activeElement);
  focusTrap = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab') return;
    const items = focusable();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const inside = roots.some((root) => root.contains(document.activeElement));
    if (event.shiftKey && (document.activeElement === first || !inside)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
      event.preventDefault(); first.focus();
    }
  };
  for (const root of roots) root.addEventListener('keydown', focusTrap);
}

export function showScreen<T>(scene: Phaser.Scene, key: string, data: T, renderer: Renderer<T>): void {
  const root = mountUi();
  const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  clearUi();
  previousFocus = trigger;
  root.dataset.screen = key;
  root.classList.toggle('ui-layer--dialog', key === 'dialogue');
  const ctx: ScreenContext<T> = {
    scene,
    data,
    go(other, payload) { scene.scene.start(other, payload); },
    refresh() { showScreen(scene, key, data, renderer); },
  };
  const result = renderer(root, ctx);
  cleanup = typeof result === 'function' ? result : null;
  owner = scene;
  syncGlobalNav(scene);
  installOwner(scene, true);
  const first = root.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]');
  first?.focus({ preventScroll: true });
}

export function showWorldHud(scene: Phaser.Scene, content: HTMLElement): void {
  clearUi();
  const root = mountUi();
  root.dataset.screen = 'world';
  const hud = hudLayer();
  if (hud) {
    hud.append(content);
    document.body.classList.add('has-hud');
  }
  owner = scene;
  syncGlobalNav(scene);
  installOwner(scene, false);
}

export type Attrs = {
  class?: string; text?: string; title?: string; type?: string; value?: string;
  placeholder?: string; disabled?: boolean; selected?: boolean; autofocus?: boolean;
  attrs?: Record<string, string>; on?: Record<string, EventListener>;
};

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Attrs = {}, children: (Node | string | null | undefined)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  if (props.title) node.title = props.title;
  if (props.type && 'type' in node) (node as HTMLInputElement).type = props.type;
  if (props.value !== undefined && 'value' in node) (node as HTMLInputElement).value = props.value;
  if (props.placeholder !== undefined && 'placeholder' in node) (node as HTMLInputElement).placeholder = props.placeholder;
  if (props.disabled !== undefined && 'disabled' in node) (node as HTMLButtonElement).disabled = props.disabled;
  if (props.selected !== undefined && 'selected' in node) (node as HTMLOptionElement).selected = props.selected;
  if (props.autofocus) node.tabIndex = 0;
  for (const [name, value] of Object.entries(props.attrs ?? {})) node.setAttribute(name, value);
  for (const [event, listener] of Object.entries(props.on ?? {})) node.addEventListener(event, listener);
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.append(child instanceof Node ? child : document.createTextNode(child));
  }
  return node;
}

export interface ButtonOptions {
  variant?: 'primary' | 'quiet' | 'danger' | 'choice' | 'ghost';
  disabled?: boolean; title?: string; full?: boolean;
}

export function button(label: string, onClick: () => void, options: ButtonOptions = {}): HTMLButtonElement {
  const classes = ['ui-btn', `ui-btn--${options.variant ?? 'quiet'}`];
  if (options.full) classes.push('ui-btn--full');
  return h('button', { class: classes.join(' '), text: label, title: options.title, disabled: options.disabled, on: { click: () => onClick() } });
}

export function pill(label: string, tone: 'info' | 'good' | 'warn' | 'muted' = 'info'): HTMLElement {
  return h('span', { class: `ui-pill ui-pill--${tone}`, text: label });
}

/** Étiquette lisible, utilisée pour les dimensions d'engagement et les types de preuve. */
export function badge(label: string, tone = 'info'): HTMLElement {
  return h('span', { class: `ui-badge ui-badge--${tone}`, text: label });
}

export function panel(title: string, body: HTMLElement, footer?: HTMLElement, className = ''): HTMLElement {
  const head = h('header', { class: 'ui-panel__head' }, [h('h2', { class: 'ui-panel__title', text: title })]);
  const children: HTMLElement[] = [head, h('div', { class: 'ui-panel__body' }, [body])];
  if (footer) children.push(h('footer', { class: 'ui-panel__foot' }, [footer]));
  return h('section', { class: `ui-panel ${className}`.trim() }, children);
}

export function prose(text: string, className = ''): HTMLElement {
  return h('p', { class: `ui-prose ${className}`.trim(), text });
}

export function row(...children: (Node | string)[]): HTMLElement {
  return h('div', { class: 'ui-row' }, children);
}

export function stack(...children: (Node | string)[]): HTMLElement {
  return h('div', { class: 'ui-stack' }, children);
}

export function grid(columns: 2 | 3 | 4, ...children: (Node | string)[]): HTMLElement {
  return h('div', { class: `ui-grid ui-grid--${columns}` }, children);
}

export function scroll(containerClass: string, ...children: (Node | string)[]): HTMLElement {
  return h('div', { class: `ui-scroll ${containerClass}`.trim() }, children);
}

export function screenShell(title: string, subtitle: string, content: HTMLElement, className = ''): HTMLElement {
  return h('div', { class: `ui-screen ui-screen--sheet ${className}`.trim() }, [
    h('div', { class: 'ui-sheet' }, [
      h('header', { class: 'ui-sheet__head' }, [
        h('h1', { class: 'ui-title', text: title }),
        h('p', { class: 'ui-subtitle', text: subtitle }),
      ]),
      content,
    ]),
  ]);
}

/** Barre de progression de la mission (étapes 1 à 10), sans effet de classement. */
export function stepBar(current: number, total = 10): HTMLElement {
  const bar = h('div', { class: 'ui-steps', attrs: { role: 'progressbar', 'aria-valuenow': String(current), 'aria-valuemin': '1', 'aria-valuemax': String(total) } });
  for (let i = 1; i <= total; i += 1) {
    bar.append(h('span', { class: `ui-step ${i === current ? 'is-current' : ''} ${i < current ? 'is-done' : ''}`.trim(), title: `Étape ${i}` }));
  }
  return bar;
}
