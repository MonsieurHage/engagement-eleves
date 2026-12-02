import Phaser from 'phaser';
import { getContext, getGameData } from '../systems/context';
import {badge, button, h, pill, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

export class MissionSelectScene extends Phaser.Scene {
  constructor() { super('MissionSelectScene'); }

  create(): void {
    const data = getGameData();
    const state = getContext(this).state;
    showScreen(this, 'missions', {}, (root, screen) => {
      const list = h('div', { class: 'ui-list' });
      const filterRow = h('div', { class: 'ui-tabs' });
      let filter = 'Toutes';
      const renderList = (): void => {
        list.replaceChildren();
        const items = data.situations.filter((s) => filter === 'Toutes' || s.lieu === filter);
        for (const situation of items) {
          const done = state.completedSituations.includes(situation.id);
          const attempts = state.situationRecords.find((r) => r.id === situation.id)?.decisions.length ?? 0;
          list.append(h('div', { class: 'ui-item' }, [
            row(
              h('div', { class: 'ui-item__title', text: `${situation.numero}. ${situation.titre}` }),
              badge(done ? 'Terminée' : 'À explorer', done ? 'good' : 'muted'),
            ),
            h('p', { class: 'ui-small ui-muted', text: `${situation.objectifProfessionnel} · ${situation.lieu} · ${situation.dureeEstimee}${attempts ? ` · ${attempts} essai(s)` : ''}` }),
            row(...situation.tags.slice(0, 3).map((tag) => badge(tag, 'muted'))),
            button('Jouer cette situation', () => screen.go('MissionScene', { situationId: situation.id, from: 'MissionSelectScene' }), { variant: done ? 'ghost' : 'primary' }),
          ]));
        }
      };
      const lieux = ['Toutes', ...new Set(data.situations.map((s) => s.lieu))];
      for (const lieu of lieux) {
        filterRow.append(button(lieu, () => {
          filter = lieu;
          filterRow.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.textContent === lieu));
          renderList();
        }, { variant: 'ghost' }));
      }
      filterRow.querySelector('button')?.classList.add('is-active');
      renderList();

      const content = stack(
        h('p', { class: 'ui-muted', text: 'Accès direct aux missions, sans déplacement dans le décor. Chaque situation est indépendante (3 à 5 minutes) et peut être rejouée pour comparer les stratégies.' }),
        row(pill(`${data.situations.length} situations`, 'info'), pill(`${state.completedSituations.length} explorées`, 'good')),
        filterRow,
        list,
        row(button('Retour au menu', () => screen.go('TitleScene')), button('Bilan', () => screen.go('BilanScene'))),
      );
      root.append(screenShell('Choisir une situation', 'Parcours flexible, aucun ordre obligatoire', scroll('missions-content', content)));
    });
  }
}
