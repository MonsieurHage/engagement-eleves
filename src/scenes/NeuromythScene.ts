import Phaser from 'phaser';
import { getContext, getGameData, persist } from '../systems/context';
import {button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { returnTo?: string }

export class NeuromythScene extends Phaser.Scene {
  constructor() { super('NeuromythScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const state = getContext(this).state;
    showScreen(this, 'neuromyth', payload, (root, screen) => {
      const list = h('div', { class: 'ui-list' });
      const feedback = h('div', { class: 'ui-stack' });
      for (const myth of data.neuromyths) {
        const answer = h('div', { class: 'ui-note', text: 'Réponse masquée — choisissez « Science » ou « Neuromythe ».' });
        list.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: myth.affirmation }),
          row(
            button('Science', () => this.reveal(myth.id, 'science', myth.verdict, answer, feedback, state, data), { variant: 'choice' }),
            button('Neuromythe / à nuancer', () => this.reveal(myth.id, 'mythe', myth.verdict, answer, feedback, state, data), { variant: 'choice' }),
          ),
          answer,
        ]));
      }
      const ret = (): void => screen.go(payload.returnTo === 'RoomScene' ? 'RoomScene' : 'NeuroScene', payload.returnTo === 'RoomScene' ? { room: 'neuro' } : {});
      const content = stack(
        h('p', { class: 'ui-muted', text: 'Pour chaque affirmation, identifiez le raisonnement scientifique. Certaines affirmations sont « à nuancer » : le verdict n’est pas toujours binaire.' }),
        list,
        h('h3', { class: 'ui-panel__title', text: 'Analyses révélées' }), feedback,
        button('Retour', ret),
      );
      root.append(screenShell('Science ou neuromythe ?', 'Déconstruire les idées reçues en neurosciences', scroll('neuromyth-content', content)));
    });
  }

  private reveal(
    id: string, choice: 'science' | 'mythe', verdict: string, answer: HTMLElement,
    feedback: HTMLElement, state: ReturnType<typeof getContext>['state'], data: ReturnType<typeof getGameData>,
  ): void {
    const myth = data.neuromyths.find((m) => m.id === id);
    if (!myth) return;
    const correct = verdict === 'neuromythe' ? choice === 'mythe' : choice === 'science';
    answer.textContent = `${correct ? 'Analyse correcte.' : 'À reconsidérer.'} ${myth.erreurRaisonnement}`;
    answer.classList.toggle('ui-note--science', correct);
    if (!state.neuromythsDone.includes(id)) state.neuromythsDone.push(id);
    void persist();
    feedback.append(h('div', { class: 'ui-item' }, [
      h('div', { class: 'ui-item__title', text: myth.affirmation }),
      h('p', { class: 'ui-small', text: `Verdict : ${myth.verdict}. ${myth.connaissanceEtayee}` }),
      h('p', { class: 'ui-small ui-muted', text: `En classe : ${myth.consequencesClasse}` }),
      h('p', { class: 'ui-small ui-muted', text: `Réfutation prudente : ${myth.articleRefute}` }),
      h('p', { class: 'ui-small', text: `Références : ${myth.referenceIds.join(', ')}` }),
    ]));
  }
}
