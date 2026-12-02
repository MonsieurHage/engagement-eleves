# Crédits et licences

## Conception

- **Raphaël Hage** — IFP d’Arras : conception pédagogique, scénarios, références et réalisation du support.
- Support de formation pour un **MIN Neurosciences CAPPEI**. Il ne constitue ni un logo institutionnel ni une validation officielle.

## Logiciels

| Composant | Usage | Licence |
| --- | --- | --- |
| Phaser 3 | Moteur de jeu 2D | MIT |
| TypeScript | Typage et compilation | Apache-2.0 |
| Vite | Build et serveur de développement | MIT |
| Vitest | Tests unitaires | MIT |
| Playwright | Tests de parcours automatisés | Apache-2.0 |
| @fontsource/atkinson-hyperlegible | Police des textes pédagogiques | SIL Open Font License |
| @fontsource/pixelify-sans | Police des titres courts rétro | SIL Open Font License |

## Créations originales

- Décors pixel art (7 environnements), écran de titre, sprites 32×48, portraits des 20 élèves et icônes PWA : générés de façon déterministe par `tools/generate_art.py` (Pillow) pour ce projet.
- Ambiance sonore et effets : synthétisés localement en WebAudio, sans fichier audio externe.
- Situations, dialogues, outils, modules et références : rédigés pour ce projet dans `data/`.

## Données et confidentialité

Aucun compte, aucun serveur applicatif, aucune télémétrie. Les sauvegardes restent dans le navigateur via IndexedDB (repli localStorage). Les exports JSON, HTML imprimables et liens externes sont générés ou ouverts localement ; les liens externes utilisent `rel="noopener noreferrer"`.
