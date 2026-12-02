import Phaser from 'phaser';
import { assetUrl } from '../data/loader';
import { getGameData } from '../systems/context';
import { audio } from '../systems/audio';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { studentId: string; returnTo?: string; room?: string }

export class DialogueScene extends Phaser.Scene {
  constructor() { super('DialogueScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const student = data.students.find((s) => s.id === payload.studentId) ?? data.students[0];
    const dialogue = data.dialogues.find((d) => d.studentId === student.id);
    showScreen(this, 'dialogue', payload, (root, screen) => {
      const transcript = h('div', { class: 'ui-stack' }, [
        h('div', { class: 'ui-quote', text: `${student.name} : ${dialogue?.accueil ?? student.voix}` }),
      ]);
      const back = (): void => {
        const target = payload.returnTo ?? 'RoomScene';
        screen.go(target, target === 'RoomScene' ? { room: payload.room } : target === 'GalleryScene' ? {} : { studentId: student.id, returnTo: 'GalleryScene' });
      };
      const topics = h('div', { class: 'ui-list' });
      for (const topic of dialogue?.sujets ?? []) {
        topics.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: topic.question }),
          button('Écouter la réponse', () => {
            transcript.append(
              h('div', { class: 'ui-quote' }, [
                h('p', { text: `${student.name} : ${topic.reponse}` }),
                h('p', { class: 'ui-small ui-muted', text: `Suite possible : ${topic.suite}` }),
              ]),
            );
            audio.play('soft');
          }, { full: true }),
        ]));
      }
      const reactions = h('div', { class: 'ui-list' }, [
        h('p', { class: 'ui-small ui-muted', text: 'Choisir un ton modifie la réaction simulée de l’élève. Aucun ton ne « corrige » l’élève.' }),
        button('Encouragement descriptif', () => transcript.append(h('p', { class: 'ui-quote', text: `${student.name} : ${student.reactions.encouragement}` })), { variant: 'choice', full: true }),
        button('Reconnaître la frustration', () => transcript.append(h('p', { class: 'ui-quote', text: `${student.name} : ${student.reactions.frustration}` })), { variant: 'choice', full: true }),
        button('Proposer une aide choisie', () => transcript.append(h('p', { class: 'ui-quote', text: `${student.name} : ${student.reactions.aide}` })), { variant: 'choice', full: true }),
        button('Valoriser une réussite', () => transcript.append(h('p', { class: 'ui-quote', text: `${student.name} : ${student.reactions.reussite}` })), { variant: 'choice', full: true }),
      ]);
      const content = stack(
        row(
          h('img', { attrs: { src: assetUrl(`portraits/${student.portrait}.png`), alt: `Portrait de ${student.name}`, style: 'width:72px;height:72px;image-rendering:pixelated;border:1px solid #617386' } }),
          h('div', {}, [h('p', { class: 'ui-prose', text: 'Dialoguez pour recueillir des informations complémentaires avant de décider. Les paroles rapportées sont construites pour l’exemple.' }), badge('Initiative de l’élève', 'good')]),
        ),
        h('div', { class: 'ui-grid ui-grid--2' }, [
          h('div', { class: 'ui-stack' }, [h('h3', { class: 'ui-panel__title', text: 'Sujets de dialogue' }), topics]),
          h('div', { class: 'ui-stack' }, [h('h3', { class: 'ui-panel__title', text: 'Transcription' }), transcript, reactions]),
        ]),
        button('Retour', back),
      );
      root.append(screenShell(`Dialogue avec ${student.name}`, 'Paroles construites pour l’exemple — écoute et initiative', scroll('dialogue-content', content)));
    });
  }
}
