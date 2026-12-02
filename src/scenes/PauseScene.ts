import Phaser from 'phaser';
import { getContext, persist } from '../systems/context';
import { downloadText, exportSaveJson } from '../storage/save';
import {button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { room?: string }

/** Pause volontaire : aucune partie n'est perdue, la sauvegarde est locale. */
export class PauseScene extends Phaser.Scene {
  constructor() { super('PauseScene'); }

  create(payload: Payload): void {
    const state = getContext(this).state;
    showScreen(this, 'pause', payload, (root, screen) => {
      const status = h('p', { class: 'ui-small ui-muted', attrs: { role: 'status', 'aria-live': 'polite' }, text: 'Progression enregistrée automatiquement sur cet appareil.' });
      const content = stack(
        h('div', { class: 'ui-note', text: 'Vous pouvez quitter et revenir plus tard : les situations commencées, les modules terminés et le plan d’action restent disponibles. Il n’y a aucun chronomètre.' }),
        h('p', { class: 'ui-prose', text: `Profil : ${state.profileName || 'Enseignant'} · ${state.completedSituations.length} situation(s) terminée(s) · ${state.modulesDone.length} module(s) exploré(s).` }),
        row(
          button('Reprendre l’exploration', () => screen.go('RoomScene', { room: payload.room ?? state.currentRoom }), { variant: 'primary', full: true }),
          button('Choisir une situation', () => screen.go('MissionSelectScene'), { full: true }),
        ),
        row(
          button('Règles et commandes (H)', () => screen.go('HelpScene', { returnTo: 'PauseScene', returnData: payload }), { full: true }),
          button('Paramètres', () => screen.go('SettingsScene', { returnTo: 'PauseScene', returnData: payload }), { full: true }),
        ),
        row(
          button('Enregistrer maintenant', () => {
            void persist().then(() => { status.textContent = 'Sauvegarde effectuée.'; });
          }, { full: true }),
          button('Exporter ma sauvegarde (.json)', () => downloadText(`engagement-${state.profileId}.json`, exportSaveJson(state)), { full: true }),
        ),
        row(
          button('Bilan de formation', () => screen.go('BilanScene')),
          button('Retour au menu', () => screen.go('TitleScene'), { variant: 'ghost' }),
        ),
        status,
      );
      root.append(screenShell('Pause', 'Reprendre, régler, sauvegarder ou quitter sans rien perdre', scroll('pause-content', content)));
    });
    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('RoomScene', { room: payload.room ?? state.currentRoom }));
  }
}
