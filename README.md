# ENGAGEMENT DES ÉLÈVES — Concrètement, comment fait-on ?

Serious game français de formation professionnelle sur l’engagement des élèves à besoins éducatifs particuliers.
Support de formation — MIN Neurosciences CAPPEI, IFP d’Arras. Aucun logo ni validation institutionnelle officielle.

Le jeu est jouable dans un navigateur, sans installation ni compte. La progression est enregistrée localement (IndexedDB, avec repli localStorage) et peut être exportée en JSON. Aucune donnée n’est envoyée à un serveur.

## Contenu

- **7 environnements** pixel art (ULIS, classe de référence, technologie, salle des professeurs, salle de régulation, laboratoire de neurosciences, bibliothèque).
- **20 élèves du parcours** et leurs dialogues, avec la voix de l’élève et des difficultés décrites comme contextuelles.
- **18 situations professionnelles** indépendantes (3 à 5 minutes chacune), structurées en 10 étapes : contexte, faits observables, dialogue, hypothèses, décision, mise en œuvre simulée, conséquences, ajustement, apport scientifique, transposition et débriefing.
- **8 modules de neurosciences** interactifs, un simulateur de renforcements et l’activité « Science ou neuromythe ? ».
- **15 outils professionnels** imprimables ou exportables, une bibliothèque de **25 références** vérifiées et un bilan de formation avec trois gestes professionnels à expérimenter.

Parcours indicatif : 45 à 60 minutes. Aucune limite de temps punitive, aucune vie, aucun score ni classement. Les situations sont rejouables pour comparer des stratégies.

## Cadre et limites

- L’ULIS est un **dispositif d’appui** : les élèves sont inscrits dans une classe de référence et leurs adaptations sont inscrites au **PPS**, dans une logique de concertation.
- La **salle de regroupement ULIS** est définie comme un espace d’appui, pas une classe de substitution : elle accueille des temps identifiés (reprise, projet, aide méthodologique, régulation) et pas nécessairement les mêmes élèves en continu. Une fiche détaillée (ce qu’elle est, ce qu’elle n’est pas, public, décisions, repères) est accessible par le bouton « Définition » du HUD ou la plaque murale de la salle.
- Le joueur **ne pose jamais de diagnostic médical**. Les profils sont construits pour l’exemple ; une catégorie diagnostique ne présume pas des besoins d’un élève.
- L’engagement est présenté comme **comportemental, émotionnel, cognitif et initiatique**. Un élève conforme et silencieux n’est pas nécessairement engagé.
- Les dix indicateurs internes sont des **hypothèses de simulation** : jamais des mesures cérébrales, jamais des « taux de dopamine », jamais des évaluations certificatives. Voir `docs/FONDEMENTS.md`.

## Démarrage

Node.js 20 ou supérieur est nécessaire.

```powershell
npm install
npm run prepare:assets
npm run dev
```

Le serveur de développement écoute par défaut sur le port 5174.

```powershell
npm run check:data   # cohérence des JSON pédagogiques
npm test             # tests unitaires (données, moteur, sauvegarde)
npm run test:e2e     # parcours automatisés dans Chromium
npm run build        # TypeScript + Vite + service worker
npm run preview      # preview du build, port 4173
```

`npm run prepare:assets` régénère les images originales avec Python/Pillow puis copie `data/` et `assets/` dans `public/`. Les images sont déjà fournies : cette étape n’est pas nécessaire pour jouer, mais elle est appelée automatiquement par `dev` et `build`.

## Commandes de jeu

| Entrée | Action |
| --- | --- |
| Flèches ou ZQSD | Se déplacer dans un environnement (facultatif) |
| `E` | Interagir avec un point d’intérêt ou un élève proche |
| `Échap` | Pause dans un environnement |
| `H` | Règles et commandes depuis n’importe quel écran |

Tout le reste est accessible par des boutons explicites, y compris l’accès direct aux missions sans déplacement. Une **barre de navigation permanente** reste présente sur chaque fenêtre (y compris les dialogues et la pause) : accueil, missions, neurosciences, outils, bibliothèque, bilan, règles, paramètres et pause. Le jeu est responsive, utilisable au clavier, et la taille du texte est réglable dans les paramètres.

Le pixel art reste net : décor logique 640×360 affiché à zoom entier ×2 dans un canvas 1280×720, sprites 32×48 en blocs entiers, vingt palettes distinctes, cheveux, visages, vêtements et accessoires détaillés. Chaque élève est ancré sur l’assise de sa chaise, devant sa table. Les textes pédagogiques sont rendus en DOM avec une police lisible. L’ambiance musicale est une mélodie douce et grave synthétisée localement, sans son continu, coupable à tout moment depuis les paramètres.

## Architecture

- `data/` : **tout le contenu pédagogique** (scénarios, élèves, références, modules, outils, indicateurs, salles). Aucun scénario n’est codé en dur dans les scènes.
- `src/scenes/` : écrans Phaser ; le canvas ne contient aucun texte pédagogique.
- `src/ui/` : couche DOM séparée du canvas, feuille de style et helpers d’interface.
- `src/systems/` : contexte, saisie, audio synthétisé, accessibilité, hooks DOM.
- `src/simulation/` : moteur déterministe d’effets simulés.
- `src/storage/` : sauvegarde locale, exports imprimables et JSON.
- `tools/` : générateur d’art original, copie des ressources, service worker, validation des données.
- `docs/DATA_SCHEMA.md` : schéma exact des fichiers JSON.

## Tests et validation

Les tests automatisés couvrent les 18 situations, les navigations, la barre de navigation permanente sur chaque écran, l’ancrage des élèves à leur table, les sauvegardes après rechargement, les raccourcis clavier, les liens externes, le plein écran, trois résolutions (1280×720, 1366×768, 1920×1080) et un **contrôle géométrique** des chevauchements et débordements de la couche DOM. Un test unitaire interdit les termes proscrits dans les textes visibles.

Résultats relevés sur une copie de travail locale (les outils Node échouent sur le chemin UNC du projet) : validation des données réussie, 14/14 tests unitaires réussis, compilation TypeScript réussie, build Vite réussi (service worker avec 85 fichiers précachés, cache `v5`), **19/19 tests Playwright réussis**.

Ces contrôles sont fonctionnels et géométriques. Ils **ne constituent pas une validation visuelle** : aucune capture d’écran n’a été inspectée visuellement dans l’environnement de développement.

## Référence bibliographique à confirmer

La référence `ref-wong2024` a été recoupée avec la base APA PsycNet (Wong, Z. Y., Liem, G. A. D., Chan, M., & Datu, J. A. D., 2024, *Journal of Educational Psychology*, 116(1), 48–75, DOI `10.1037/edu0000833`). L’accès au texte intégral reste non vérifié ; cette limite est signalée dans l’interface de la bibliothèque.

## Déploiement

Le build produit un site statique dans `dist/` avec un service worker précachant les ressources. Les URLs sont relatives (`base: './'`), ce qui permet une publication à la racine d’un domaine ou dans un sous-dossier GitHub Pages (`https://<compte>.github.io/<dépôt>/`). Aucun serveur applicatif ni variable d’environnement n’est nécessaire.

### Publication automatisée

Le workflow `.github/workflows/deploy.yml` est prêt mais **n’a pas été exécuté** : aucune publication n’a eu lieu depuis cet environnement. Pour l’activer :

1. Créer le dépôt distant puis pousser ce dossier sur la branche `main`.
2. Dans les paramètres du dépôt, activer **Pages → Source : GitHub Actions**.
3. Le workflow `Déploiement GitHub Pages` se déclenche sur chaque `push` sur `main`, ou manuellement via l’onglet **Actions → Run workflow**.

Il enchaîne : installation des dépendances, installation de Chromium, validation des données, typage, tests unitaires, tests de parcours sur le build réel, build de production, contrôle des fichiers publiés, puis publication de l’artefact `dist/`. La publication est **bloquée** si une étape échoue. Le fichier `.nojekyll` ajouté au build évite tout filtrage par Jekyll.

### Vérification locale avant publication

```powershell
npm run check:data
npm test
npm run test:e2e
npm run build
```

Les fichiers à servir sont ceux de `dist/` : `index.html`, `manifest.webmanifest`, `sw.js`, `data/`, `assets/`. Le service worker est enregistré avec une portée relative au dossier du site. Pour un test local du build : `npm run preview`.

Aucun `package-lock.json` n’est fourni dans cet environnement : le workflow utilise `npm install` plutôt que `npm ci`.

## Licences et crédits

Voir `docs/CREDITS.md`. Conception et rédaction : Raphaël Hage (IFP d’Arras). Les visuels et les sons sont générés originalement pour ce projet ; Phaser, Vite, TypeScript et les polices utilisées conservent leurs licences respectives.
