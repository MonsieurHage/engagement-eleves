import Phaser from 'phaser';
import { getContext, persist } from '../systems/context';
import { button, h, row, screenShell, scroll, showScreen, stack } from '../ui/dom';
import { createInitialState, ensureRecords } from '../simulation/engine';

export class ProfileScene extends Phaser.Scene {
  constructor() { super('ProfileScene'); }

  create(): void {
    this.cameras.main.setBackgroundColor('#0e1723');
    showScreen(this, 'profile', {}, (root, screen) => {
      const input = h('input', { class: 'ui-field', type: 'text', value: 'Enseignant', attrs: { maxlength: '40', 'aria-label': 'Votre prénom ou identifiant' } });
      let avatar: 'teacher_f' | 'teacher_m' = 'teacher_f';
      const choices = row(
        button('Veste bordeaux · chemise crème (1)', () => {
          avatar = 'teacher_f';
          choices.querySelectorAll('button').forEach((b, i) => b.classList.toggle('is-active', i === 0));
        }, { variant: 'primary', full: true }),
        button('Veste bordeaux · chemise crème (2)', () => {
          avatar = 'teacher_m';
          choices.querySelectorAll('button').forEach((b, i) => b.classList.toggle('is-active', i === 1));
        }, { full: true }),
      );
      choices.querySelector('button')?.classList.add('is-active');

      const content = stack(
        h('p', { class: 'ui-prose', text: 'Choisissez simplement un identifiant local. Aucun compte n’est créé, aucune donnée n’est envoyée. Vous pourrez modifier ces informations plus tard.' }),
        h('label', { class: 'ui-label', text: 'Identifiant local' }), input,
        h('label', { class: 'ui-label', text: 'Apparence de l’enseignant' }), choices,
        row(
          button('Entrer dans la salle ULIS', () => {
            const ctx = getContext(this);
            const state = createInitialState({ name: input.value.trim() || 'Enseignant', avatar });
            ctx.state = state;
            ensureRecords(state, ctx.data);
            void persist().then(() => screen.go('RoomScene', { room: 'ulis' }));
          }, { variant: 'primary' }),
          button('Retour', () => screen.go('TitleScene')),
        ),
      );
      root.append(screenShell('Bienvenue', 'Un parcours sans compte, sauvegardé sur cet appareil', scroll('profile-content', content)));
    });
  }
}
