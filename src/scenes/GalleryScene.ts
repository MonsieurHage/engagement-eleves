import Phaser from 'phaser';
import { assetUrl } from '../data/loader';
import { getGameData } from '../systems/context';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { returnTo?: string; room?: string }

export class GalleryScene extends Phaser.Scene {
  constructor() { super('GalleryScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    showScreen(this, 'gallery', payload, (root, screen) => {
      const gridNode = h('div', { class: 'ui-gallery' });
      const ret = (): void => screen.go(payload.returnTo === 'RoomScene' ? 'RoomScene' : 'TitleScene', payload.returnTo === 'RoomScene' ? { room: payload.room } : {});
      for (const student of data.students) {
        const card = h('article', { class: 'ui-card' }, [
          h('img', { attrs: { src: assetUrl(`portraits/${student.portrait}.png`), alt: `Portrait de ${student.name}` } }),
          h('h3', { text: student.name }),
          h('p', { class: 'ui-small', text: `Classe de référence : ${student.classeReference}` }),
          button('Voir le profil', () => screen.go('StudentDetailScene', { studentId: student.id, returnTo: 'GalleryScene' }), { full: true }),
        ]);
        gridNode.append(card);
      }
      const content = stack(
        h('p', { class: 'ui-muted', text: 'Vingt élèves du parcours aux caractéristiques évolutives. Le profil ne présume pas des adaptations à mettre en œuvre : celles-ci relèvent du PPS, de l’observation contextualisée et de la concertation.' }),
        row(...['TSA', 'TDAH', 'Langage', 'Développement intellectuel', 'Anxiété', 'Communication', 'Sensoriel / moteur'].map((t) => badge(t, 'muted'))),
        gridNode,
        button('Retour', ret),
      );
      root.append(screenShell('Galerie des élèves', 'Profils construits pour l’exemple — aucun diagnostic posé par le joueur', scroll('gallery-content', content)));
    });
  }
}
