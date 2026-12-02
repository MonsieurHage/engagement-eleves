import Phaser from 'phaser';
import { getGameData } from '../systems/context';
import { badge, button, h, row, screenShell, scroll, stack, showScreen } from '../ui/dom';

interface Payload { room?: string }

/**
 * Fiche de présentation d'une salle. Le contenu vient exclusivement de `data/rooms/rooms.json` :
 * aucune définition pédagogique n'est codée en dur dans la scène.
 */
export class RoomDefinitionScene extends Phaser.Scene {
  constructor() { super('RoomDefinitionScene'); }

  create(payload: Payload): void {
    const rooms = getGameData().rooms;
    const room = rooms.find((candidate) => candidate.id === payload?.room) ?? rooms[0];
    showScreen(this, 'room-definition', payload, (root, screen) => {
      const backToRoom = (): void => screen.go('RoomScene', { room: room.id });
      const definition = room.definition;
      const content = definition
        ? stack(
          h('div', { class: 'ui-note ui-note--science' }, [
            h('h2', { class: 'ui-panel__title', text: 'En une phrase' }),
            h('p', { class: 'ui-prose', text: definition.essentiel }),
          ]),
          row(...definition.reperes.map((label) => badge(label, 'muted'))),
          h('div', { class: 'ui-note ui-note--veil' }, [
            h('h2', { class: 'ui-panel__title', text: 'Ce que cette salle n’est pas' }),
            h('ul', {}, definition.ceNestPas.map((item) => h('li', { text: item }))),
          ]),
          h('div', { class: 'ui-grid ui-grid--2' }, definition.sections.map((section) => h('div', { class: 'ui-item' }, [
            h('h3', { class: 'ui-item__title', text: section.titre }),
            h('p', { class: 'ui-prose ui-small', text: section.texte }),
          ]))),
          h('p', { class: 'ui-small ui-muted', text: room.ambience }),
        )
        : stack(
          h('p', { class: 'ui-prose', text: room.description }),
          h('p', { class: 'ui-prose ui-muted', text: room.ambience }),
        );

      const points = room.hotspots
        .filter((hotspot) => hotspot.action.type !== 'roominfo')
        .map((hotspot) => hotspot.label);
      content.append(
        h('div', { class: 'ui-note' }, [
          h('h2', { class: 'ui-panel__title', text: 'Points d’intérêt dans la salle' }),
          row(...points.map((label) => badge(label))),
        ]),
        row(
          button('Revenir à la salle', backToRoom, { variant: 'primary' }),
          button('Missions', () => screen.go('MissionSelectScene'), { variant: 'quiet' }),
          button('Règles et cadre', () => screen.go('HelpScene', { returnTo: 'RoomDefinitionScene', returnData: { room: room.id } }), { variant: 'quiet' }),
        ),
      );

      root.append(screenShell(room.titre, room.sousTitre, scroll('room-definition-content', content)));
    });
  }
}

/** Utilisé par RoomScene pour ouvrir la fiche depuis le HUD ou un point d’intérêt. */
export function openRoomDefinition(scene: Phaser.Scene, roomId: string): void {
  scene.scene.start('RoomDefinitionScene', { room: roomId });
}
