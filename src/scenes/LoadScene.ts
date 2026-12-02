import Phaser from 'phaser';
import { getContext, persist } from '../systems/context';
import { deleteProfile, exportSaveJson, listProfiles, loadState } from '../storage/save';
import { button, h, row, screenShell, scroll, showScreen, stack } from '../ui/dom';

export class LoadScene extends Phaser.Scene {
  constructor() { super('LoadScene'); }

  create(): void {
    showScreen(this, 'load', {}, (root, screen) => {
      const list = h('div', { class: 'ui-list' }, [h('p', { class: 'ui-muted', text: 'Lecture des sauvegardes locales…' })]);
      const status = h('p', { class: 'ui-small ui-muted', attrs: { role: 'status', 'aria-live': 'polite' } });
      const render = async (): Promise<void> => {
        const profiles = await listProfiles();
        list.replaceChildren();
        if (!profiles.length) {
          list.append(h('p', { class: 'ui-prose', text: 'Aucune sauvegarde sur cet appareil. Utilisez « Commencer » pour créer un parcours.' }));
          return;
        }
        for (const profile of profiles) {
          const entry = stack(
            h('div', { class: 'ui-item__title', text: profile.name || 'Enseignant' }),
            h('p', { class: 'ui-small ui-muted', text: `Créé le ${profile.createdAt.slice(0, 10)} · mis à jour le ${profile.updatedAt.slice(0, 10)}` }),
            row(
              button('Reprendre', () => {
                void loadState(profile.id).then((state) => {
                  if (!state) return;
                  getContext(this).state = state;
                  void persist().then(() => screen.go('RoomScene', { room: state.currentRoom }));
                });
              }, { variant: 'primary' }),
              button('Exporter .json', () => {
                void loadState(profile.id).then((state) => {
                  if (!state) return;
                  const blob = exportSaveJson(state);
                  const a = h('a', { attrs: { href: `data:application/json;charset=utf-8,${encodeURIComponent(blob)}`, download: `engagement-${profile.id}.json` } });
                  a.click();
                });
              }),
              button('Supprimer', () => {
                void deleteProfile(profile.id).then(() => { status.textContent = 'Sauvegarde supprimée.'; void render(); });
              }, { variant: 'danger' }),
            ),
          );
          entry.classList.add('ui-item');
          list.append(entry);
        }
      };
      void render();
      root.append(screenShell('Reprendre', 'Sauvegardes enregistrées uniquement sur cet appareil', scroll('load-content', stack(list, status, button('Retour au menu', () => screen.go('TitleScene'))))));
    });
  }
}
