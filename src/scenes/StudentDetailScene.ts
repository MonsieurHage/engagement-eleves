import Phaser from 'phaser';
import { assetUrl } from '../data/loader';
import { getGameData, getState } from '../systems/context';
import { indicatorKey } from '../simulation/engine';
import { INDICATORS } from '../interfaces/types';
import {button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { studentId: string; returnTo?: string; room?: string }

export class StudentDetailScene extends Phaser.Scene {
  constructor() { super('StudentDetailScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const state = getState();
    const student = data.students.find((s) => s.id === payload.studentId) ?? data.students[0];
    showScreen(this, 'student-detail', payload, (root, screen) => {
      const indicators = h('div', { class: 'ui-grid ui-grid--2' });
      for (const id of INDICATORS) {
        const label = data.progress.indicateurs.find((i) => i.id === id)?.nom ?? id;
        const value = state.indicators[indicatorKey(student.id, id)] ?? 50;
        indicators.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: label }),
          h('div', { class: 'ui-steps', attrs: { role: 'meter', 'aria-valuenow': String(value), 'aria-valuemin': '0', 'aria-valuemax': '100' } },
            [...Array(10)].map((_, i) => h('span', { class: `ui-step ${i * 10 < value ? 'is-done' : ''}`.trim() }))),
          h('p', { class: 'ui-small ui-muted', text: `Valeur simulée : ${value}/100` }),
        ]));
      }
      const content = stack(
        row(h('img', { attrs: { src: assetUrl(`portraits/${student.portrait}.png`), alt: `Portrait de ${student.name}`, style: 'width:96px;height:96px;image-rendering:pixelated;border:1px solid #617386' } }),
          h('div', {}, [h('h2', { class: 'ui-panel__title', text: student.name }), h('p', { class: 'ui-muted', text: `Classe de référence : ${student.classeReference}` })])),
        h('div', { class: 'ui-note ui-note--veil ui-small', text: student.avertissement }),
        h('dl', { class: 'ui-kv' }, [
          h('dt', { text: 'Acquis' }), h('dd', { text: student.acquis.join(', ') }),
          h('dt', { text: 'Centres d’intérêt' }), h('dd', { text: student.centresInteret.join(', ') }),
          h('dt', { text: 'Ressources personnelles' }), h('dd', { text: student.ressourcesPersonnelles.join(', ') }),
          h('dt', { text: 'Stratégies maîtrisées' }), h('dd', { text: student.strategiesMaitrisees.join(', ') }),
          h('dt', { text: 'Besoins d’accompagnement' }), h('dd', { text: student.besoinsAccompagnement.join(', ') }),
          h('dt', { text: 'Difficultés contextuelles' }), h('dd', { text: student.difficultesContextuelles.map((d) => `${d.contexte} : ${d.difficulté}`).join(' ; ') }),
          h('dt', { text: 'Préférences exprimées' }), h('dd', { text: student.preferencesExprimees.join(', ') }),
          h('dt', { text: 'Expériences antérieures' }), h('dd', { text: student.experiencesScolaires.join(', ') }),
          h('dt', { text: 'Accompagnements' }), h('dd', { text: student.accompagnements.join(', ') }),
        ]),
        h('p', { class: 'ui-quote', text: `« ${student.voix} »` }),
        h('h3', { class: 'ui-panel__title', text: 'Indicateurs de simulation (hypothèses, pas des mesures)' }),
        indicators,
        row(
          button('Dialoguer avec cet élève', () => screen.go('DialogueScene', { studentId: student.id, returnTo: 'StudentDetailScene' }), { variant: 'primary' }),
          button('Retour', () => screen.go(payload.returnTo === 'GalleryScene' ? 'GalleryScene' : payload.returnTo === 'RoomScene' ? 'RoomScene' : 'TitleScene', payload.returnTo === 'RoomScene' ? { room: payload.room } : {})),
        ),
      );
      root.append(screenShell(student.name, 'Profil d’élève et indicateurs simulés', scroll('student-content', content)));
    });
  }
}
