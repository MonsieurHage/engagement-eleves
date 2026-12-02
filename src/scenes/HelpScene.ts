import Phaser from 'phaser';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';
import type { ScreenContext } from '../ui/dom';

interface Payload { returnTo?: string; returnData?: object }

/** Règles du jeu et commandes : accessibles à tout moment par le bouton « Aide » ou la touche H. */
export class HelpScene extends Phaser.Scene {
  constructor() { super('HelpScene'); }

  create(payload: Payload): void {
    const back = (screen: ScreenContext): void => screen.go(payload.returnTo ?? 'TitleScene', payload.returnData ?? {});
    showScreen(this, 'help', payload, (root, screen) => {
      const keys = h('dl', { class: 'ui-kv' }, [
        h('dt', { text: 'Flèches ou ZQSD' }), h('dd', { text: 'Se déplacer dans les environnements (facultatif : les missions sont accessibles directement au menu « Missions »).' }),
        h('dt', { text: 'E' }), h('dd', { text: 'Interagir avec un point d’intérêt ou un élève, lorsque vous êtes à proximité.' }),
        h('dt', { text: 'Échap' }), h('dd', { text: 'Ouvrir la pause dans un environnement ; revenir en arrière depuis la pause.' }),
        h('dt', { text: 'H' }), h('dd', { text: 'Afficher ces règles depuis n’importe quel écran.' }),
      ]);
      const content = stack(
        h('div', { class: 'ui-note ui-note--science' }, [
          h('h2', { class: 'ui-panel__title', text: 'Ce que propose le jeu' }),
          h('p', { class: 'ui-prose', text: 'Dix-huit situations professionnelles construites pour l’exemple, indépendantes et rejouables. Chacune dure environ trois à cinq minutes : observer, dialoguer, formuler des hypothèses, décider, voir des effets simulés, ajuster, puis débriefer.' }),
          h('p', { class: 'ui-prose', text: 'Le parcours complet représente environ 45 à 60 minutes. Il n’y a ni temps imparti punitif, ni vies, ni score, ni classement. Aucune réponse n’est imposée : plusieurs stratégies peuvent être défendables selon le contexte.' }),
        ]),
        h('h2', { class: 'ui-panel__title', text: 'Commandes minimales' }), keys,
        h('div', { class: 'ui-note ui-note--veil' }, [
          h('h2', { class: 'ui-panel__title', text: 'Cadre professionnel' }),
          h('ul', {}, [
            h('li', { text: 'L’ULIS est un dispositif d’appui : les élèves restent inscrits dans une classe de référence et participent aux activités communes selon leur PPS.' }),
            h('li', { text: 'Le PPS est un document collectif. Les adaptations relèvent de la concertation et de l’observation contextualisée, pas d’une décision unilatérale.' }),
            h('li', { text: 'Le joueur ne pose aucun diagnostic médical. Les profils d’élèves sont construits pour l’exemple.' }),
          ]),
        ]),
        h('h2', { class: 'ui-panel__title', text: 'Engagement : quatre dimensions imbriquées' }),
        h('div', { class: 'ui-grid ui-grid--2' }, [
          h('div', { class: 'ui-item' }, [h('h3', { class: 'ui-item__title', text: 'Comportemental' }), h('p', { class: 'ui-small', text: 'Participation, entrée dans la tâche, persévérance, usage des aides.' })]),
          h('div', { class: 'ui-item' }, [h('h3', { class: 'ui-item__title', text: 'Émotionnel' }), h('p', { class: 'ui-small', text: 'Intérêt, sentiment de sécurité, réactions face à la difficulté.' })]),
          h('div', { class: 'ui-item' }, [h('h3', { class: 'ui-item__title', text: 'Cognitif' }), h('p', { class: 'ui-small', text: 'Compréhension du but, investissement stratégique, autorégulation.' })]),
          h('div', { class: 'ui-item' }, [h('h3', { class: 'ui-item__title', text: 'Initiative' }), h('p', { class: 'ui-small', text: 'Choix, demandes d’aide, expression des besoins, prises d’initiative de l’élève.' })]),
        ]),
        h('p', { class: 'ui-prose', text: 'Un élève conforme et silencieux n’est pas nécessairement engagé. Les indicateurs du jeu sont des hypothèses de simulation, pas des mesures cérébrales ni des évaluations certificatives.' }),
        row(...['Aucun diagnostic', 'Aucun score', 'Aucun chronomètre', 'Sauvegarde locale', 'PPS et concertation'].map((t) => badge(t, 'muted'))),
        row(
          button('Comprendre les neurosciences', () => screen.go('NeuroScene'), { variant: 'primary' }),
          button('Paramètres', () => screen.go('SettingsScene', { returnTo: 'HelpScene', returnData: payload })),
          button('Retour', () => back(screen), { variant: 'ghost' }),
        ),
      );
      root.append(screenShell('Consignes et règles', 'Comment jouer, dans quel cadre et avec quelles limites', scroll('help-content', content)));
    });
  }
}
