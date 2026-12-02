# Schéma des données — ENGAGEMENT DES ÉLÈVES

Tous les fichiers sont des **JSON valides** (UTF-8, accents directs, pas de commentaires).
Le moteur lit ces fichiers au démarrage depuis `public/data/` (copiés depuis `data/`).
Le schéma TypeScript de référence est `src/interfaces/types.ts`.

Règles rédactionnelles communes (impératives) :

- Tout est en **français**.
- Aucun texte ne présente un cas comme un témoignage réel documenté : ce sont des **cas construits pour l’exemple, inspirés de pratiques professionnelles plausibles**.
- Aucun besoin n'est déduit automatiquement d'une catégorie diagnostique. Deux élèves « avec le même trouble » peuvent avoir des besoins différents.
- Aucune référence inventée. Pour chaque référence : indiquer si le texte intégral est accessible ; sinon le signaler explicitement.
- Aucun indicateur nommé « taux de dopamine », « niveau cérébral » ou « potentiel neurologique ».
- Les effets numériques sont des hypothèses de simulation, jamais des mesures.
- Les ids sont stables, en minuscules, sans accents (ex. `sit01`, `neu1`, `ref-fredricks2004`).

## `data/students/students.json`
Tableau de 20 objets :
`id, name, index, classeReference, sprite, portrait, acquis[], centresInteret[], ressourcesPersonnelles[], strategiesMaitrisees[], besoinsAccompagnement[], difficultesContextuelles[{contexte, difficulté}], preferencesExprimees[], experiencesScolaires[], accompagnements[], voix, reactions{encouragement,frustration,aide,reussite}, avertissement`.
`sprite` = `student_01` … `student_20`, `portrait` = `portrait_01` … `portrait_20`.
`avertissement` rappelle que le profil ne présume pas des adaptations à mettre en œuvre.

## `data/dialogues/dialogues.json`
Tableau de 20 objets (un par élève) :
`studentId, accueil, sujets[{id,question,reponse,suite}]` (4 sujets minimum), `reactionPositive, reactionCritique`.

## `data/situations/situations.json`
Objet `{ "version": 1, "situations": [ ... 18 objets ... ] }`.
Chaque situation contient exactement :
`id, numero (1..18), titre, lieu, studentId, dureeEstimee, contexte, objectifProfessionnel,
faitsObservables[{id,texte,dimension,source}], informationsComplementaires[{id,titre,texte,source}],
dialogue[{enseignant,eleve}] (3 à 5 échanges),
hypotheses[{id,texte,dimension,plausibilite,referenceIds}] (3 minimum, dont au moins une plausible faible),
options[{id,label,description,hypothesesCiblees,dimension,effets,effetsDiffers?,qualite,conditions,limites,referenceIds,pourquoiAussiPertinente,essaisNecessaires?}] (4 options, pas de réponse évidente, au moins 2 pertinentes),
miseEnOeuvre{narration[3-5 phrases],signalSimule},
consequence{courtTerme,moyenTerme,variationIndicateurs[{id,valeur,commentaire}]},
ajustement{introduction, options[{id,label,description,effets,qualite,referenceIds}]} (3 options),
apportScientifique{texte,schema,referenceIds},
transposition{principe,gestes[],conditions,indicateurs[]},
debrief{faits[],hypothesesPlausibles[],decision,effetsSimules[],limites[],alternatives[],references[],conditionsTransfert},
questionsReflexives[3 chaînes], tags[], modulesIds[]`.

`dimension` ∈ `comportemental | emotionnel | cognitif | initiative`.
`source` ∈ `observation | production | dialogue | environnement`.
`qualite` ∈ `pertinente | partielle | risquee`.
Clés d'effets autorisées uniquement : `entreeTache, comprehensionBut, mobilisation, perseverance, qualiteProduction, usageAides, demandeAide, participationSociale, expressionBesoins, autonomie`. Valeurs entre -2 et +2. Effets parfois nuls ou contrastés ; ne pas toujours récompenser.

## `data/modules/modules.json`
`{ "version":1, "modules":[ 8 objets ] }`
Chaque module : `id (neu1..neu8), numero, titre, resume, explication[] (3-5 paragraphes), schema{legende,etapes[],balises[]}, exempleScolaire, ideeRecue{affirmation,correction}, strategie{titre,gestes[],vigilance}, activite{consigne,type,choices[{id,label,correct,feedback}],explication}, referenceIds[], duree`.
Thèmes dans l'ordre : 1 Attention, 2 Mémoire de travail/charge cognitive, 3 Motivation (autodétermination), 4 Dopamine/récompense, 5 Émotions/stress, 6 Fonctions exécutives, 7 Sentiment d'efficacité personnelle, 8 Métacognition.

## `data/references/references.json`
`{ "verifiedAt": "2026-11-26", "noteGenerale": "...", "references": [ ... ] }`
Chaque référence : `id, authors, year, title, doi, url, sourceType, evidenceStrength, publicationType, population, methodology, results[], limits[], generalization, implications, fullTextAccessible, fullTextNote, verifiedAt, verificationMethod, tags[]`.
`sourceType` ∈ `meta_analyse | revue_systematique | etude_experimentale | etude_observationnelle | modele_theorique | recommandation_professionnelle | texte_reglementaire`.
`evidenceStrength` ∈ `elevee | moderee | faible | prescription | non_verifiee`.
Références obligatoires : Fredricks 2004 ; Ryan & Deci 2020 ; Howard et al. 2021 ; Bureau et al. 2022 ; Deci Koestner Ryan 1999 ; Cerasoli et al. 2014 ; Schultz Dayan Montague 1997 ; Diamond (fonctions exécutives) ; Sweller (charge cognitive) ; Bandura (sentiment d'efficacité) ; Wisniewski Zierer Hattie 2020 ; CSEN (2 pages) ; CAST UDL 3.0 ; EEF SEND ; EEF Métacognition ; lois/circulaires/décrets français fournis. Ajouter 2-3 publications récentes complémentaires **vérifiées** et noter les contradictions éventuelles dans `limits`/`generalization`.

## `data/tools/tools.json`
`{ "version":1, "outils":[ 15 objets ] }`
Chaque outil : `id, titre, categorie, description, usage, sections[{titre,description,champs[{id,label,indication,exemple,type}]}], modeleRempli{titre,lignes[]}, referenceIds[]`.
`type` ∈ `texte | case | echelle | date`.
Les 15 outils : fiche d'observation de l'engagement ; grille d'identification des obstacles ; checklist de début d'activité ; modèle de consigne segmentée ; fiche de planification ; emploi du temps visuel ; fiche d'autoévaluation ; échelle de difficulté perçue ; fiche de demande d'aide ; fiche de choix d'activité ; outil de suivi des progrès ; grille de concertation entre professionnels ; fiche d'analyse des renforcements ; plan d'action individuel ; grille d'accessibilité d'une activité pédagogique.

## `data/neuromyths/neuromyths.json`
Tableau de 9 objets : `id, affirmation, verdict ('neuromythe'|'a_nuancer'), erreurRaisonnement, connaissanceEtayee, consequencesClasse, articleRefute, referenceIds[]`.
Les 9 affirmations sont celles listées dans le cahier des charges (10 %, visuel/auditif, gauche/droite, dopamine plaisir, toute récompense, imagerie cérébrale, immobilité=attention, diagnostic suffit, numérique motive tous).

## `data/rewards/rewards.json`
`{ introduction, principes[], modalities[{id,nom,categorie,description,mecanisme,beneficesPossibles[],risques[],conditions[],indicatoursSurveiller[],nonNegociable,referenceIds[]}] (8 modalités), scenarios[{id,titre,situation,objectif,modalities[],question,reponsesAttendues[],referenceIds[]}] (3), gardeFous[] }`.
Modalités : récompenses matérielles ; jetons ; renforcements sociaux ; encouragements descriptifs ; rétroactions informatives ; conséquences naturelles ; plaisir de comprendre ; progression vers un objectif personnel.

## `data/progress/progress.json`
`{ avertissement, echelle[{valeur,label}], indicateurs[{id,nom,definition,observables[],nonMesure}] (10), jalons[{id,titre,condition,message}] }`.

## `data/rooms/rooms.json`
`{ "version":1, "salles":[ 7 objets ] }`
`id ∈ ulis|classe|techno|professeurs|regulation|neuro|bibliotheque`, `titre, sousTitre, description, ambience, definition?, image, hotspots[{id,x,y,width,height,label,action{type,target?},description}], npcs[{studentId,x,y,pose}], situationIds[]`.
Coordonnées en pixels dans un monde logique **640 × 360** ; `pose ∈ sit|sit-write|sit-talk|debout`.
Les hotspots servent aux interactions clavier/souris ; `action.type ∈ situation|module|tool|room|info|roominfo|rewards|neuromyth|gallery|bilan`.
`definition` est une fiche facultative affichée par `RoomDefinitionScene` : `{ essentiel, ceNestPas[], sections[{titre,texte}], reperes[] }`. Elle est renseignée pour la salle ULIS ; les autres salles retombent sur `description` et `ambience`.

## `data/strategies/strategies.json`
`{ "version":1, "strategies":[{id,nom,principe,gestes[],vigilance,referenceIds[]}] }` — catalogue de 12 stratégies professionnelles.

## `data/index.json`
`{ "version":1, "order":["sit01", ... "sit18"] }`
