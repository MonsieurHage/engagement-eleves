import Phaser from 'phaser';
import { getContext, getGameData, persist } from '../systems/context';
import { audio } from '../systems/audio';
import { applyEffects, completeSituation, indicatorLabel, recordDecision, startSituation } from '../simulation/engine';
import { badge, button, h, pill, row, screenShell, scroll, showScreen, stepBar } from '../ui/dom';
import type { AppliedEffect } from '../simulation/engine';
import type { Situation, StrategyOption } from '../interfaces/types';

interface MissionPayload { situationId: string; from?: string; room?: string; replayOf?: string }
interface Session {
  step: number;
  facts: string[];
  infos: string[];
  dialogueIndex: number;
  hypotheses: string[];
  option: StrategyOption | null;
  narrationIndex: number;
  effects: AppliedEffect[];
  adjustmentId: string | null;
  adjustEffects: AppliedEffect[];
  reflections: string[];
  replay: boolean;
}

const TITLES = [
  '1. Présentation du contexte', '2. Observation de faits', '3. Dialogue avec l’élève',
  '4. Identification d’hypothèses', '5. Choix d’une intervention', '6. Mise en œuvre simulée',
  '7. Observation des conséquences', '8. Ajustement', '9. Apport scientifique', '10. Transposition',
];

export class MissionScene extends Phaser.Scene {
  private rerender: (() => void) | null = null;

  constructor() { super('MissionScene'); }

  create(data: MissionPayload): void {
    const gameData = getGameData();
    const situation = gameData.situations.find((s) => s.id === data.situationId) ?? gameData.situations[0];
    const student = gameData.students.find((s) => s.id === situation.studentId);
    const session: Session = {
      step: 1, facts: [], infos: [], dialogueIndex: 1, hypotheses: [], option: null,
      narrationIndex: 1, effects: [], adjustmentId: null, adjustEffects: [], reflections: ['', '', ''], replay: Boolean(data.replayOf),
    };
    startSituation(getContext(this).state, situation.id, situation.studentId, data.replayOf);

    const render = (): void => {
      showScreen(this, 'mission', data, (root, screen) => {
        const footer = h('div', { class: 'ui-panel__foot' });
        const body = h('div', { class: 'ui-stack' });
        const goStep = (n: number): void => {
          session.step = n;
          audio.play('soft');
          render();
        };
        const back = (): void => {
          if (session.step === 1) screen.go(data.from === 'RoomScene' ? 'RoomScene' : 'MissionSelectScene', data.from === 'RoomScene' ? { room: data.room } : {});
          else goStep(session.step - 1);
        };
        const next = (): void => goStep(Math.min(10, session.step + 1));

        body.append(stepBar(session.step));
        body.append(h('h2', { class: 'ui-panel__title', text: TITLES[session.step - 1] }));

        if (session.step === 1) this.stepContext(body, situation, student?.name ?? 'un élève', session.replay, next);
        if (session.step === 2) this.stepObservation(body, situation, session, next);
        if (session.step === 3) this.stepDialogue(body, situation, session, student?.name ?? 'l’élève', next);
        if (session.step === 4) this.stepHypotheses(body, situation, session, next);
        if (session.step === 5) this.stepChoice(body, situation, session, next);
        if (session.step === 6) this.stepImplementation(body, situation, session, next);
        if (session.step === 7) this.stepConsequences(body, situation, session, next);
        if (session.step === 8) this.stepAdjustment(body, situation, session, next);
        if (session.step === 9) this.stepScience(body, situation, next);
        if (session.step === 10) this.stepTransposition(body, situation, session, footer, screen, data);

        footer.append(
          row(
            button('Étape précédente', back, { variant: 'ghost' }),
            button('Aide', () => screen.go('HelpScene', { returnTo: 'MissionScene', returnData: data }), { variant: 'ghost' }),
            button('Quitter la mission', () => screen.go(data.from === 'RoomScene' ? 'RoomScene' : 'MissionSelectScene', data.from === 'RoomScene' ? { room: data.room } : {}), { variant: 'ghost' }),
          ),
        );

        const panelNode = h('section', { class: 'ui-panel' }, [
          h('div', { class: 'ui-panel__body' }, [body]), footer,
        ]);
        root.append(screenShell(`${situation.numero}. ${situation.titre}`, `Cas construit pour l’exemple · ${situation.lieu} · ${situation.dureeEstimee}`, scroll('mission-content', panelNode)));
      });
    };
    this.rerender = render;
    render();
  }

  private stepContext(body: HTMLElement, situation: Situation, studentName: string, replay: boolean, next: () => void): void {
    body.append(
      h('p', { class: 'ui-prose', text: situation.contexte }),
      h('p', { class: 'ui-prose', text: `Objectif professionnel : ${situation.objectifProfessionnel}` }),
      row(pill(`Élève du parcours : ${studentName}`, 'muted'), pill(`Durée indicative : ${situation.dureeEstimee}`, 'info')),
      h('div', { class: 'ui-note ui-note--veil', text: replay
        ? 'Nouvelle tentative : les conséquences précédentes restent consultables dans le débriefing. Aucune sanction, aucun classement.'
        : 'Vous observerez, dialoguerez, formulerez des hypothèses, agirez, vérifierez puis ajusterez. Aucune limite de temps punitive.' }),
      button('Observer la situation', next, { variant: 'primary' }),
    );
  }

  private stepObservation(body: HTMLElement, situation: Situation, session: Session, next: () => void): void {
    body.append(h('p', { class: 'ui-muted', text: 'Cochez au moins deux faits observables. Vous pouvez consulter la production, le dialogue et l’environnement avant de décider.' }));
    const list = h('div', { class: 'ui-list' });
    for (const fact of situation.faitsObservables) {
      const btn = button(`${session.facts.includes(fact.id) ? '✓ ' : '○ '} ${fact.texte}`, () => {
        const i = session.facts.indexOf(fact.id);
        if (i >= 0) session.facts.splice(i, 1); else session.facts.push(fact.id);
        audio.play('blip');
        this.repaint(body, session, situation, next);
      }, { variant: 'choice', full: true });
      list.append(h('div', {}, [btn, row(
        badge(fact.dimension, fact.dimension === 'emotionnel' ? 'warn' : fact.dimension === 'cognitif' ? 'good' : 'info'),
        badge(`Source : ${fact.source}`, 'muted'),
      )]));
    }
    body.append(list);
    body.append(h('h3', { class: 'ui-panel__title', text: 'Informations complémentaires (facultatives)' }));
    const infoList = h('div', { class: 'ui-list' });
    for (const info of situation.informationsComplementaires) {
      infoList.append(h('div', { class: 'ui-item' }, [
        h('div', { class: 'ui-item__title', text: info.titre }),
        h('p', { class: 'ui-small', text: session.infos.includes(info.id) ? info.texte : 'Contenu non consulté — cliquez pour révéler.' }),
        h('p', { class: 'ui-small ui-muted', text: `Source simulée : ${info.source}` }),
        button(session.infos.includes(info.id) ? 'Consulté' : 'Consulter', () => {
          if (!session.infos.includes(info.id)) session.infos.push(info.id);
          this.repaint(body, session, situation, next);
        }, { variant: 'ghost' }),
      ]));
    }
    body.append(infoList);
    body.append(button('Continuer vers le dialogue', () => {
      if (session.facts.length < 2) {
        body.insertBefore(h('p', { class: 'ui-red', text: 'Sélectionnez au moins deux faits observables pour poursuivre.' }), body.children[1]);
        return;
      }
      next();
    }, { variant: 'primary' }));
  }

  private repaint(_body: HTMLElement, _session: Session, _situation: Situation, _next: () => void): void {
    // Re-rendu complet via le renderer : la sélection reste dans l'objet `session`.
    this.rerender?.();
  }

  private stepDialogue(body: HTMLElement, situation: Situation, session: Session, studentName: string, next: () => void): void {
    body.append(h('p', { class: 'ui-muted', text: `Échange avec ${studentName}. Le dialogue est une reconstitution pédagogique, pas un enregistrement d’élève.` }));
    const box = h('div', { class: 'ui-stack' });
    for (const [i, line] of situation.dialogue.slice(0, session.dialogueIndex).entries()) {
      box.append(h('div', { class: 'ui-quote' }, [
        h('p', { class: 'ui-small ui-gold', text: `Enseignant : ${line.enseignant}` }),
        h('p', { text: `${studentName} : ${line.eleve}` }),
      ]));
      void i;
    }
    body.append(box);
    if (session.dialogueIndex < situation.dialogue.length) {
      body.append(button('Poursuivre l’échange', () => { session.dialogueIndex += 1; this.repaint(body, session, situation, next); }, { variant: 'primary' }));
    } else {
      body.append(button('Continuer vers les hypothèses', next, { variant: 'primary' }));
    }
  }

  private stepHypotheses(body: HTMLElement, situation: Situation, session: Session, next: () => void): void {
    body.append(h('p', { class: 'ui-muted', text: 'Sélectionnez une ou plusieurs hypothèses plausibles. Aucune n’est déduite d’une catégorie diagnostique.' }));
    for (const hypothesis of situation.hypotheses) {
      body.append(button(`${session.hypotheses.includes(hypothesis.id) ? '✓ ' : '○ '} ${hypothesis.texte}`, () => {
        const i = session.hypotheses.indexOf(hypothesis.id);
        if (i >= 0) session.hypotheses.splice(i, 1); else session.hypotheses.push(hypothesis.id);
        this.repaint(body, session, situation, next);
      }, { variant: 'choice', full: true }));
      body.append(row(badge(hypothesis.dimension), badge(`Plausibilité simulée : ${hypothesis.plausibilite}`, hypothesis.plausibilite === 'faible' ? 'muted' : 'warn')));
    }
    body.append(h('div', { class: 'ui-note', text: session.infos.length
      ? `Informations complémentaires consultées : ${session.infos.length}. Elles peuvent infirmer une hypothèse.`
      : 'Vous pouvez revenir à l’étape 2 pour consulter des informations complémentaires avant de décider.' }));
    body.append(button('Continuer vers le choix d’intervention', () => {
      if (!session.hypotheses.length) {
        body.insertBefore(h('p', { class: 'ui-red', text: 'Sélectionnez au moins une hypothèse.' }), body.children[1]);
        return;
      }
      const ctx = getContext(this);
      const record = startSituation(ctx.state, situation.id, situation.studentId);
      record.hypothèsesChoisies = [...session.hypotheses];
      void persist();
      next();
    }, { variant: 'primary' }));
  }

  private stepChoice(body: HTMLElement, situation: Situation, session: Session, next: () => void): void {
    const ctx = getContext(this);
    const record = startSituation(ctx.state, situation.id, situation.studentId);
    if (record.decisions.length) {
      body.append(h('div', { class: 'ui-note', text: `Tentatives déjà enregistrées : ${record.decisions.map((d) => `${d.tour}. ${d.label} (${d.qualite})`).join(' · ')}` }));
    }
    body.append(h('p', { class: 'ui-muted', text: 'Plusieurs stratégies peuvent être pertinentes. Choisissez en fonction des faits observés, du contexte et des informations complémentaires.' }));
    for (const option of situation.options) {
      const item = h('div', { class: `ui-item ${session.option?.id === option.id ? 'is-selected' : ''}`.trim() }, [
        h('div', { class: 'ui-item__title', text: option.label }),
        h('p', { class: 'ui-small', text: option.description }),
        row(badge(`Dimension : ${option.dimension}`), badge(`Condition : ${option.conditions}`, 'muted')),
        button(session.option?.id === option.id ? 'Intervention retenue' : 'Choisir cette intervention', () => {
          session.option = option;
          this.repaint(body, session, situation, next);
        }, { variant: session.option?.id === option.id ? 'primary' : 'ghost' }),
      ]);
      body.append(item);
    }
    body.append(button('Mettre en œuvre l’intervention choisie', () => {
      if (!session.option) {
        body.insertBefore(h('p', { class: 'ui-red', text: 'Choisissez une intervention avant de continuer.' }), body.children[1]);
        return;
      }
      const seed = `${ctx.state.profileId}:${situation.id}`;
      session.effects = recordDecision(ctx.state, situation.id, situation.studentId, session.option, seed);
      void persist();
      audio.play('validate');
      next();
    }, { variant: 'primary' }));
  }

  private stepImplementation(body: HTMLElement, situation: Situation, session: Session, next: () => void): void {
    const narration = situation.miseEnOeuvre.narration;
    for (const line of narration.slice(0, session.narrationIndex)) body.append(h('p', { class: 'ui-prose', text: line }));
    if (session.narrationIndex < narration.length) {
      body.append(button('Continuer la mise en œuvre', () => { session.narrationIndex += 1; this.repaint(body, session, situation, next); }, { variant: 'primary' }));
    } else {
      body.append(button('Observer les conséquences', next, { variant: 'primary' }));
    }
  }

  private stepConsequences(body: HTMLElement, situation: Situation, session: Session, next: () => void): void {
    body.append(h('p', { class: 'ui-prose', text: situation.consequence.courtTerme }));
    body.append(h('p', { class: 'ui-prose ui-muted', text: situation.consequence.moyenTerme }));
    const table = h('table', { class: 'ui-table' });
    table.append(h('thead', {}, [h('tr', {}, [h('th', { text: 'Indicateur de simulation' }), h('th', { text: 'Variation' }), h('th', { text: 'Lecture prudente' })])]));
    const tbody = h('tbody');
    for (const effect of session.effects) {
      tbody.append(h('tr', {}, [
        h('td', { text: indicatorLabel(getGameData(), effect.indicator) }),
        h('td', { text: effect.delta === 0 ? '0 (non observé)' : `${effect.delta > 0 ? '+' : ''}${effect.delta}` }),
        h('td', { text: effect.note }),
      ]));
    }
    for (const declared of situation.consequence.variationIndicateurs) {
      if (session.effects.some((e) => e.indicator === declared.id)) continue;
      tbody.append(h('tr', {}, [
        h('td', { text: indicatorLabel(getGameData(), declared.id) }),
        h('td', { text: '—' }),
        h('td', { text: declared.commentaire }),
      ]));
    }
    table.append(tbody);
    body.append(table);
    body.append(h('div', { class: 'ui-note ui-note--veil', text: `${situation.miseEnOeuvre.signalSimule} Ces valeurs sont des hypothèses internes : elles ne mesurent pas un état cérébral et doivent être confrontées à l’observation réelle.` }));
    if (session.option?.effetsDiffers) {
      body.append(h('div', { class: 'ui-note', text: `Effet possible à plus long terme (${session.option.effetsDiffers.delai}) : ${session.option.effetsDiffers.note}` }));
    }
    body.append(button('Envisager un ajustement', next, { variant: 'primary' }));
  }

  private stepAdjustment(body: HTMLElement, situation: Situation, session: Session, next: () => void): void {
    body.append(h('p', { class: 'ui-prose', text: situation.ajustement.introduction }));
    for (const option of situation.ajustement.options) {
      body.append(h('div', { class: 'ui-item' }, [
        h('div', { class: 'ui-item__title', text: option.label }),
        h('p', { class: 'ui-small', text: option.description }),
        button(session.adjustmentId === option.id ? 'Ajustement retenu' : 'Choisir cet ajustement', () => {
          session.adjustmentId = option.id;
          const ctx = getContext(this);
          session.adjustEffects = applyEffects(ctx.state, situation.studentId, option.effets, `${ctx.state.profileId}:${situation.id}:adjust:${option.id}`, { attenuate: true });
          const record = startSituation(ctx.state, situation.id, situation.studentId);
          record.ajustementId = option.id;
          void persist();
          this.repaint(body, session, situation, next);
        }, { variant: session.adjustmentId === option.id ? 'primary' : 'ghost' }),
      ]));
    }
    body.append(button('Continuer vers l’apport scientifique', next, { variant: 'primary' }));
  }

  private stepScience(body: HTMLElement, situation: Situation, next: () => void): void {
    body.append(h('div', { class: 'ui-note ui-note--science' }, [
      h('p', { class: 'ui-prose', text: situation.apportScientifique.texte }),
      h('p', { class: 'ui-small ui-muted', text: `Schéma simplifié : ${situation.apportScientifique.schema}` }),
    ]));
    const refs = h('div', { class: 'ui-list' });
    for (const id of situation.apportScientifique.referenceIds) {
      const ref = getGameData().references.find((r) => r.id === id);
      if (!ref) continue;
      refs.append(h('div', { class: 'ui-item' }, [
        h('div', { class: 'ui-item__title', text: `${ref.authors} (${ref.year})` }),
        h('p', { class: 'ui-small', text: ref.title }),
        ref.url ? h('a', { class: 'ui-link ui-small', text: ref.url, attrs: { href: ref.url, target: '_blank', rel: 'noopener noreferrer' } }) : h('p', { class: 'ui-small ui-muted', text: ref.doi }),
      ]));
    }
    body.append(refs);
    body.append(button('Continuer vers la transposition', next, { variant: 'primary' }));
  }

  private stepTransposition(
    body: HTMLElement, situation: Situation, session: Session, footer: HTMLElement,
    screen: { go(key: string, payload?: object): void }, data: MissionPayload,
  ): void {
    body.append(h('p', { class: 'ui-prose', text: situation.transposition.principe }));
    body.append(h('div', { class: 'ui-note' }, [h('ul', {}, situation.transposition.gestes.map((g) => h('li', { text: g })))]));
    body.append(h('p', { class: 'ui-small ui-muted', text: `Conditions : ${situation.transposition.conditions}` }));
    body.append(h('p', { class: 'ui-small ui-muted', text: `Indicateurs observables en classe : ${situation.transposition.indicateurs.join(' · ')}` }));
    const labels = ['Qu’ai-je réellement observé ?', 'Quelle barrière puis-je réduire ?', 'Comment vérifier les effets de mon intervention ?'];
    for (const [i, label] of situation.questionsReflexives.entries()) {
      const area = h('textarea', {
        class: 'ui-textarea', placeholder: label,
        attrs: { 'aria-label': labels[i] ?? label },
        on: { input: (event: Event) => { session.reflections[i] = (event.target as HTMLTextAreaElement).value; } },
      });
      area.value = session.reflections[i] ?? '';
      body.append(h('label', { class: 'ui-label', text: label }), area);
    }
    footer.prepend(button('Enregistrer et afficher le débriefing', () => {
      completeSituation(getContext(this).state, situation.id, session.reflections);
      void persist().then(() => {
        if (session.reflections.every((r) => !r.trim())) audio.play('soft');
        screen.go('DebriefScene', { situationId: situation.id, from: data.from, room: data.room });
      });
    }, { variant: 'primary' }));
    body.append(h('div', { class: 'ui-note ui-note--veil', text: 'Vous pourrez recommencer la situation et comparer les conséquences de différentes stratégies. Aucune sanction ni classement.' }));
    void labels;
  }
}
