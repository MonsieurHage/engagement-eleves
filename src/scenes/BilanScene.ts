import Phaser from 'phaser';
import { getContext, getGameData, persist } from '../systems/context';
import { downloadText, exportBilanHtml } from '../storage/save';
import { progressSummary } from '../simulation/engine';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';
import type { ActionPlanGoal } from '../interfaces/types';

export class BilanScene extends Phaser.Scene {
  constructor() { super('BilanScene'); }

  create(): void {
    const data = getGameData();
    const state = getContext(this).state;
    state.flags.bilanVu = true;
    void persist();
    showScreen(this, 'bilan', {}, (root, screen) => {
      const summary = progressSummary(state, data);
      const stats = h('div', { class: 'ui-grid ui-grid--4' }, [
        h('div', { class: 'ui-item' }, [h('div', { class: 'ui-item__title', text: `${summary.situations}/18` }), h('p', { class: 'ui-small', text: 'Situations explorées' })]),
        h('div', { class: 'ui-item' }, [h('div', { class: 'ui-item__title', text: `${summary.modules}/8` }), h('p', { class: 'ui-small', text: 'Modules de neurosciences' })]),
        h('div', { class: 'ui-item' }, [h('div', { class: 'ui-item__title', text: String(summary.decisions) }), h('p', { class: 'ui-small', text: 'Décisions argumentées' })]),
        h('div', { class: 'ui-item' }, [h('div', { class: 'ui-item__title', text: String(summary.stars.length) }), h('p', { class: 'ui-small', text: 'Hypothèses examinées' })]),
      ]);
      const explored = h('div', { class: 'ui-list' });
      for (const situation of data.situations.filter((s) => state.completedSituations.includes(s.id))) {
        explored.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: `${situation.numero}. ${situation.titre}` }),
          h('p', { class: 'ui-small', text: `Objectif : ${situation.objectifProfessionnel}` }),
        ]));
      }
      const goals = h('div', { class: 'ui-stack' });
      const labels = ['Geste 1', 'Geste 2', 'Geste 3'];
      for (let i = 0; i < 3; i += 1) {
        const existing = state.actionPlan[i];
        const fields = [
          ['situation', 'Dans quelle situation ?', 'Ex. : début d’activité en classe de sciences'],
          ['objectif', 'Avec quel objectif ?', 'Ex. : rendre l’entrée dans la tâche plus prévisible'],
          ['amenagements', 'Avec quels aménagements ?', 'Ex. : consigne segmentée, repère visuel, choix limité'],
          ['indicateurs', 'Avec quels indicateurs observables ?', 'Ex. : délai d’entrée, demandes d’aide, production commencée'],
          ['reevaluation', 'À quel moment réévaluer les effets ?', 'Ex. : après trois séances, en concertation'],
        ] as const;
        const inputs: Record<string, HTMLInputElement> = {};
        const card = h('div', { class: 'ui-item' }, [
          h('h3', { class: 'ui-panel__title', text: labels[i] ?? `Geste ${i + 1}` }),
          ...fields.map(([key, label, placeholder]) => {
            const input = h('input', { class: 'ui-field', type: 'text', attrs: { placeholder, 'aria-label': `${labels[i]} — ${label}` } });
            input.value = existing?.[key] ?? '';
            inputs[key] = input;
            return h('div', {}, [h('label', { class: 'ui-label', text: label }), input]);
          }),
        ]);
        goals.append(card);
        // Conservation des saisies dans le plan d'action à la frappe.
        card.addEventListener('input', () => {
          const goal: ActionPlanGoal = {
            id: `goal${i + 1}`, titre: labels[i] ?? `Geste ${i + 1}`,
            situation: inputs.situation.value, objectif: inputs.objectif.value,
            amenagements: inputs.amenagements.value, indicateurs: inputs.indicateurs.value,
            reevaluation: inputs.reevaluation.value,
          };
          state.actionPlan[i] = goal;
          void persist();
        });
      }
      const content = stack(
        h('div', { class: 'ui-note ui-note--veil', text: 'Les indicateurs du jeu sont des hypothèses de simulation. Ce bilan ne constitue ni une évaluation certificative ni une mesure neuropsychologique.' }),
        stats,
        h('h3', { class: 'ui-panel__title', text: 'Situations explorées' }), explored,
        h('h3', { class: 'ui-panel__title', text: 'Obstacles identifiés' }),
        h('ul', {}, summary.stars.map((s) => h('li', { text: s }))),
        h('h3', { class: 'ui-panel__title', text: 'Points à approfondir' }),
        h('p', { class: 'ui-prose', text: 'Confronter ces hypothèses à l’observation réelle, au PPS, aux données de concertation et aux effets mesurés dans votre contexte.' }),
        h('h3', { class: 'ui-panel__title', text: 'Trois gestes professionnels à expérimenter' }), goals,
        row(
          button('Exporter le bilan imprimable (.html)', () => downloadText('bilan-engagement-eleves.html', exportBilanHtml(state, data), 'text/html;charset=utf-8'), { variant: 'primary' }),
          button('Exporter le plan d’action (.json)', () => downloadText('plan-action-engagement.json', JSON.stringify(state.actionPlan, null, 2))),
          button('Retour au menu', () => screen.go('TitleScene')),
        ),
        row(...['Observation contextualisée', 'Concertation', 'PPS', 'Adaptations', 'Réévaluation'].map((t) => badge(t, 'muted'))),
      );
      root.append(screenShell('Bilan de formation', 'Situations, obstacles, stratégies, connaissances et plan d’action', scroll('bilan-content', content)));
    });
  }
}
