import Phaser from 'phaser';
import { getContext, getGameData, persist } from '../systems/context';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { returnTo?: string }

export class RewardScene extends Phaser.Scene {
  constructor() { super('RewardScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const state = getContext(this).state;
    const rewards = data.rewards;
    showScreen(this, 'rewards', payload, (root, screen) => {
      const chosen = h('div', { class: 'ui-note', text: 'Sélectionnez deux modalités à comparer : une première, une seconde.' });
      const selected: string[] = [];
      const select = (id: string): void => {
        if (selected.includes(id)) selected.splice(selected.indexOf(id), 1);
        else { selected.push(id); if (selected.length > 2) selected.shift(); }
        chosen.textContent = selected.length
          ? `Modalités sélectionnées : ${selected.map((s) => rewards.modalities.find((m) => m.id === s)?.nom ?? s).join(' · ')}`
          : 'Sélectionnez deux modalités à comparer.';
      };
      const cards = h('div', { class: 'ui-list' });
      for (const modality of rewards.modalities) {
        cards.append(h('div', { class: 'ui-item' }, [
          row(h('div', { class: 'ui-item__title', text: modality.nom }), badge(modality.categorie, 'muted')),
          h('p', { class: 'ui-small', text: modality.description }),
          h('p', { class: 'ui-small ui-muted', text: `Mécanisme : ${modality.mecanisme}` }),
          h('p', { class: 'ui-small', text: `Bénéfices possibles : ${modality.beneficesPossibles.join(' ; ')}` }),
          h('p', { class: 'ui-small ui-red', text: `Risques : ${modality.risques.join(' ; ')}` }),
          h('p', { class: 'ui-small', text: `Conditions : ${modality.conditions.join(' ; ')}` }),
          h('p', { class: 'ui-small', text: `Indicateurs à surveiller : ${modality.indicatoursSurveiller.join(' ; ')}` }),
          h('p', { class: 'ui-note ui-note--veil ui-small', text: `Non négociable : ${modality.nonNegociable}` }),
          button('Ajouter à la comparaison', () => select(modality.id), { variant: 'ghost', full: true }),
        ]));
      }
      const scenarioBox = h('div', { class: 'ui-stack' });
      for (const scenario of rewards.scenarios) {
        scenarioBox.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: scenario.titre }),
          h('p', { class: 'ui-small', text: scenario.situation }),
          h('p', { class: 'ui-small', text: `Objectif : ${scenario.objectif}` }),
          h('p', { class: 'ui-small', text: scenario.question }),
          button('Afficher les pistes', () => {
            scenarioBox.append(h('div', { class: 'ui-note ui-note--science', text: scenario.reponsesAttendues.join(' · ') }));
            if (!state.rewardScenariosDone.includes(scenario.id)) state.rewardScenariosDone.push(scenario.id);
            void persist();
          }, { variant: 'ghost' }),
        ]));
      }
      const ret = (): void => screen.go(payload.returnTo === 'RoomScene' ? 'RoomScene' : payload.returnTo === 'NeuroScene' ? 'NeuroScene' : 'TitleScene', payload.returnTo === 'RoomScene' ? { room: 'neuro' } : {});
      const content = stack(
        ...rewards.principes.map((p) => h('p', { class: 'ui-prose', text: p })),
        h('div', { class: 'ui-note ui-note--veil', text: rewards.gardeFous.join(' ') }),
        chosen,
        h('h3', { class: 'ui-panel__title', text: 'Modalités de renforcement et de rétroaction' }), cards,
        h('h3', { class: 'ui-panel__title', text: 'Scénarios de comparaison' }), scenarioBox,
        row(button('Retour', ret)),
      );
      root.append(screenShell('Simulateur de renforcements', 'Comparer les effets possibles, sans condamner systématiquement les aides externes', scroll('rewards-content', content)));
    });
  }
}
