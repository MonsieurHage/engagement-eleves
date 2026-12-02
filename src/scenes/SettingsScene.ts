import Phaser from 'phaser';
import { getContext, persist } from '../systems/context';
import { audio } from '../systems/audio';
import { applyAccessibility, toggleFullscreen } from '../systems/accessibility';
import { DEFAULT_SETTINGS, type Settings } from '../interfaces/types';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { returnTo?: string; returnData?: object }

/** Préférences locales : son, taille du texte, mouvement réduit, plein écran. */
export class SettingsScene extends Phaser.Scene {
  constructor() { super('SettingsScene'); }

  create(payload: Payload): void {
    const state = getContext(this).state;
    const settings = state.settings;
    showScreen(this, 'settings', payload, (root, screen) => {
      const toggle = (label: string, description: string, get: () => boolean, set: (value: boolean) => void): HTMLElement => {
        const btn = button(`${get() ? 'Activé' : 'Désactivé'} — ${label}`, () => {
          set(!get());
          btn.textContent = `${get() ? 'Activé' : 'Désactivé'} — ${label}`;
          btn.classList.toggle('is-active', get());
          void persist();
        }, { variant: 'choice', full: true });
        btn.classList.toggle('is-active', get());
        return h('div', { class: 'ui-item' }, [h('div', { class: 'ui-item__title', text: label }), h('p', { class: 'ui-small ui-muted', text: description }), btn]);
      };
      const textScale = h('select', { class: 'ui-select', on: { change: () => {
        settings.textScale = Number((textScale as HTMLSelectElement).value);
        applyAccessibility(settings);
        void persist();
      } } });
      for (const [value, label] of [['0.9', 'Compact (90 %)'], ['1', 'Normal (100 %)'], ['1.15', 'Large (115 %)'], ['1.3', 'Très large (130 %)']]) {
        textScale.append(h('option', { value, text: label, selected: String(settings.textScale) === value }));
      }
      const refreshLabel = (): void => { fullscreen.textContent = `${document.fullscreenElement ? 'Activé' : 'Désactivé'} — Plein écran`; fullscreen.classList.toggle('is-active', Boolean(document.fullscreenElement)); };
      const fullscreen = button('', async () => {
        await toggleFullscreen(!document.fullscreenElement);
        settings.fullscreen = Boolean(document.fullscreenElement);
        refreshLabel();
        void persist();
      }, { variant: 'choice', full: true });
      refreshLabel();
      document.addEventListener('fullscreenchange', refreshLabel);
      this.events.once('shutdown', () => document.removeEventListener('fullscreenchange', refreshLabel));

      const content = stack(
        h('p', { class: 'ui-muted', text: 'Ces réglages sont enregistrés sur cet appareil. Aucun son n’est téléchargé : l’ambiance est synthétisée localement et peut être coupée à tout moment.' }),
        toggle('Musique douce', 'Quelques notes graves et espacées, synthétisées localement et coupables à tout moment.',
          () => settings.music,
          (value) => { settings.music = value; audio.applySettings(settings); }),
        toggle('Effets sonores', 'Retours courts sur les actions et les validations.',
          () => settings.sfx,
          (value) => { settings.sfx = value; }),
        h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: 'Taille du texte' }),
          h('p', { class: 'ui-small ui-muted', text: 'Les textes pédagogiques restent nets : seul le pixel art est agrandi par blocs.' }),
          textScale,
        ]),
        h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: 'Plein écran' }),
          h('p', { class: 'ui-small ui-muted', text: 'Le navigateur peut refuser cette demande : le jeu reste jouable dans la fenêtre.' }),
          fullscreen,
        ]),
        toggle('Mouvement réduit', 'Supprime les animations d’interface non essentielles.',
          () => settings.reducedMotion,
          (value) => { settings.reducedMotion = value; applyAccessibility(settings); }),
        toggle('Aides contextuelles', 'Affiche les consignes et les repères dans l’environnement.',
          () => settings.contextualHints,
          (value) => { settings.contextualHints = value; }),
        row(
          button('Rétablir les réglages par défaut', () => {
            Object.assign(settings, DEFAULT_SETTINGS, { keys: { ...DEFAULT_SETTINGS.keys } });
            applyAccessibility(settings);
            audio.applySettings(settings);
            void persist().then(() => screen.go('SettingsScene', payload));
          }, { variant: 'danger' }),
          badge('Enregistrement automatique', 'good'),
        ),
        row(button('Retour', () => screen.go(payload.returnTo ?? 'TitleScene', payload.returnData ?? {}), { variant: 'primary' })),
      );
      root.append(screenShell('Paramètres', 'Adapter le jeu à vos besoins — sans compte ni serveur', scroll('settings-content', content)));
    });
  }
}

/** Utilitaire de typage pour les réglages modifiés (évite toute duplication locale). */
export type SettingsPatch = Partial<Settings>;
