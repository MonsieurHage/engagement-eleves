import Phaser from 'phaser';
import { getContext, getGameData } from '../systems/context';
import {badge, button, h, pill, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { returnTo?: string }

export class NeuroScene extends Phaser.Scene {
  constructor() { super('NeuroScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const state = getContext(this).state;
    showScreen(this, 'neuro', payload, (root, screen) => {
      const list = h('div', { class: 'ui-list' });
      for (const module of data.modules) {
        const done = state.modulesDone.includes(module.id);
        list.append(h('div', { class: 'ui-item' }, [
          row(
            h('div', { class: 'ui-item__title', text: `${module.numero}. ${module.titre}` }),
            badge(done ? 'Module terminé' : `${module.duree} · à explorer`, done ? 'good' : 'muted'),
          ),
          h('p', { class: 'ui-small', text: module.resume }),
          button('Ouvrir le module', () => screen.go('ModuleScene', { moduleId: module.id, returnTo: payload.returnTo ?? 'NeuroScene' }), { variant: done ? 'ghost' : 'primary' }),
        ]));
      }
      const ret = (): void => screen.go(payload.returnTo === 'RoomScene' ? 'RoomScene' : 'TitleScene', payload.returnTo === 'RoomScene' ? { room: 'neuro' } : {});
      const content = stack(
        h('p', { class: 'ui-muted', text: 'Huit modules courts et interactifs, accessibles sans connaissance préalable des neurosciences. Chaque module distingue les connaissances étayées, les idées reçues et les gestes professionnels possibles.' }),
        row(pill(`${state.modulesDone.length}/8 modules terminés`, 'info')),
        list,
        row(
          button('Science ou neuromythe ?', () => screen.go('NeuromythScene', { returnTo: 'NeuroScene' })),
          button('Simulateur de renforcements', () => screen.go('RewardScene', { returnTo: 'NeuroScene' })),
          button('Bibliothèque scientifique', () => screen.go('LibraryScene', { returnTo: 'NeuroScene' })),
          button('Retour', ret, { variant: 'ghost' }),
        ),
      );
      root.append(screenShell('Comprendre les neurosciences', 'Laboratoire interactif — 8 modules', scroll('neuro-content', content)));
    });
  }
}
