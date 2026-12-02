import Phaser from 'phaser';
import { getContext } from '../systems/context';
import { importSaveJson } from '../storage/save';
import { button, h, pill, row, screenShell, scroll, showScreen } from '../ui/dom';
import type { ScreenContext } from '../ui/dom';
import { persist } from '../systems/context';

export class TitleScene extends Phaser.Scene {
  constructor() { super('TitleScene'); }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0b121b');
    if (this.textures.exists('title-bg')) this.add.image(width / 2, height / 2, 'title-bg').setDisplaySize(width, height).setAlpha(0.9);

    const missing = this.registry.get('missingAssets') as string[] | undefined;
    showScreen(this, 'title', { missing }, (root, screen) => {
      const status = h('p', { class: 'ui-prose ui-small ui-muted', attrs: { role: 'alert', 'aria-live': 'polite', style: 'min-height:2.6em;' } });
      if (missing?.length) status.textContent = `${missing.length} ressource(s) graphique(s) absente(s) — relancez « prepare:assets ».`;
      const file = h('input', {
        type: 'file', attrs: { accept: '.json,application/json', style: 'display:none' },
        on: { change: () => void this.importSave(file, status, screen) },
      });

      const hero = h('div', { class: 'ui-hero' }, [
        h('h1', { text: 'ENGAGEMENT\nDES ÉLÈVES' }),
        h('p', { class: 'ui-hero__sub', text: 'Concrètement, comment fait-on ?' }),
        h('p', { class: 'ui-hero__meta', text: 'Serious game de formation professionnelle — enseignants spécialisés, coordonnateurs ULIS, enseignants de classe ordinaire, CAPPEI, MIN Neurosciences.' }),
        h('p', { class: 'ui-hero__meta', text: 'MIN Neurosciences CAPPEI · IFP d’Arras · Réalisé par Raphaël Hage' }),
        h('p', { class: 'ui-small ui-muted', text: 'Parcours indicatif : 45 à 60 minutes. Missions indépendantes de 3 à 5 minutes, sans temps punitif.' }),
        h('p', { class: 'ui-small ui-muted', text: 'Support pédagogique : il n’est ni un logo institutionnel ni une validation officielle de l’établissement de formation.' }),
      ]);

      const actions = h('div', { class: 'ui-home-actions' }, [
        button('Commencer', () => screen.go('ProfileScene'), { variant: 'primary', full: true }),
        button('Reprendre', () => screen.go('LoadScene'), { full: true }),
        button('Choisir une situation', () => screen.go('MissionSelectScene'), { full: true }),
        button('Comprendre les neurosciences', () => screen.go('NeuroScene'), { full: true }),
        button('Consignes et règles', () => screen.go('HelpScene', { returnTo: 'TitleScene' }), { full: true }),
        button('Bibliothèque scientifique', () => screen.go('LibraryScene', { returnTo: 'TitleScene' }), { full: true }),
        row(
          button('Paramètres', () => screen.go('SettingsScene', { returnTo: 'TitleScene' }), { full: true }),
          button('Crédits', () => screen.go('CreditsScene'), { full: true }),
        ),
        row(
          button('Boîte à outils', () => screen.go('ToolsScene', { returnTo: 'TitleScene' }), { full: true }),
          button('Bilan de formation', () => screen.go('BilanScene'), { full: true }),
        ),
        button('Importer une sauvegarde (.json)', () => file.click(), { variant: 'ghost', full: true }),
        status,
        file,
      ]);

      const content = scroll('title-content',
        h('div', { class: 'ui-title-screen' }, [hero, actions]),
        row(
          pill('20 ÉLÈVES DU PARCOURS', 'muted'), pill('18 SITUATIONS', 'info'),
          pill('8 MODULES', 'good'), pill('SAUVEGARDE LOCALE', 'muted'),
        ),
      );
      content.setAttribute('style', 'flex:1;');
      root.append(screenShell('', '', content, 'ui-screen--title'));
      // Le titre principal est dans le hero : on retire l'en-tête vide.
      root.querySelector('.ui-sheet__head')?.remove();
      return undefined;
    });
  }

  private async importSave(file: HTMLInputElement, status: HTMLElement, screen: ScreenContext): Promise<void> {
    const selected = file.files?.[0];
    if (!selected) return;
    status.textContent = 'Import de la sauvegarde…';
    try {
      const state = importSaveJson(await selected.text());
      const ctx = getContext(this);
      ctx.state = state;
      await persist();
      screen.go('RoomScene', { room: state.currentRoom });
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Import impossible.';
    }
  }
}
