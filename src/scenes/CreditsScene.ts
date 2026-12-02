import Phaser from 'phaser';
import { getGameData } from '../systems/context';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

/** Crédits, licences et limites institutionnelles du support. */
export class CreditsScene extends Phaser.Scene {
  constructor() { super('CreditsScene'); }

  create(): void {
    const data = getGameData();
    const verifiedAt = (data.manifest as { verifiedAt?: string }).verifiedAt ?? '2026-11-26';
    showScreen(this, 'credits', {}, (root, screen) => {
      const content = stack(
        h('div', { class: 'ui-note ui-note--veil', text: 'Support pédagogique réalisé pour un MIN Neurosciences CAPPEI. Il n’est ni un logo officiel ni une validation institutionnelle. Les situations, les élèves et leurs paroles sont des construits pour l’exemple.' }),
        h('h2', { class: 'ui-panel__title', text: 'Conception et rédaction' }),
        h('p', { class: 'ui-prose', text: 'Raphaël Hage — IFP d’Arras. Scénarios, orientation pédagogique, références et mise en forme.' }),
        h('h2', { class: 'ui-panel__title', text: 'Références' }),
        h('p', { class: 'ui-prose', text: `${data.references.length} références verifiées le ${verifiedAt}, avec type de publication, population, méthode, résultats, limites, généralisation et date de vérification. Les références dont le texte intégral n’est pas accessible sont signalées comme telles dans la bibliothèque.` }),
        h('p', { class: 'ui-small ui-muted', text: 'Le jeu ne remplace ni la lecture des textes originaux, ni le PPS, ni la concertation professionnelle. Les contradictions entre synthèses scientifiques sont explicitement présentées.' }),
        h('h2', { class: 'ui-panel__title', text: 'Technologie et licences' }),
        h('ul', {}, [
          h('li', { text: 'Phaser 3 — moteur de jeu 2D, licence MIT.' }),
          h('li', { text: 'TypeScript et Vite — outillage de développement, licences Apache-2.0 et MIT.' }),
          h('li', { text: 'Atkinson Hyperlegible — police de lecture, SIL Open Font License.' }),
          h('li', { text: 'Pixelify Sans — police rétro réservée aux titres courts, SIL Open Font License.' }),
          h('li', { text: 'Pixel art, décors, portraits, sons et scénarios : créations originales générées pour ce projet.' }),
        ]),
        h('h2', { class: 'ui-panel__title', text: 'Confidentialité' }),
        h('p', { class: 'ui-prose', text: 'Aucun compte, aucune inscription et aucun envoi de données. Les sauvegardes restent dans le navigateur (IndexedDB, avec repli localStorage) et peuvent être exportées en JSON. Les liens externes s’ouvrent dans un nouvel onglet.' }),
        row(...['Créations originales', 'Sans compte', 'Sans serveur', 'Références vérifiées'].map((t) => badge(t, 'muted'))),
        button('Retour au menu', () => screen.go('TitleScene'), { variant: 'primary' }),
      );
      root.append(screenShell('Crédits et licences', 'Support de formation — aucun usage institutionnel officiel', scroll('credits-content', content)));
    });
  }
}
