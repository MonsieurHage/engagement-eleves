import Phaser from 'phaser';
import { getContext, getGameData } from '../systems/context';
import {button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';

interface Payload { situationId: string; from?: string; room?: string }

export class DebriefScene extends Phaser.Scene {
  constructor() { super('DebriefScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const state = getContext(this).state;
    const situation = data.situations.find((s) => s.id === payload.situationId) ?? data.situations[0];
    const record = state.situationRecords.find((r) => r.id === situation.id);

    showScreen(this, 'debrief', payload, (root, screen) => {
      const back = (): void => screen.go(payload.from === 'RoomScene' ? 'RoomScene' : 'MissionSelectScene', payload.from === 'RoomScene' ? { room: payload.room } : {});
      const section = (title: string, lines: string[]): HTMLElement => h('section', { class: 'ui-item' }, [
        h('h3', { class: 'ui-panel__title', text: title }),
        h('ul', {}, lines.map((line) => h('li', { text: line }))),
      ]);

      const decisions = (record?.decisions ?? []).map((d) => h('tr', {}, [
        h('td', { text: `Tentative ${d.tour}` }),
        h('td', { text: d.label }),
        h('td', { text: d.qualite }),
        h('td', { text: Object.entries(d.effets).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(' · ') || 'aucun effet déclaré' }),
      ]));
      const table = h('table', { class: 'ui-table' }, [
        h('thead', {}, [h('tr', {}, [h('th', { text: 'Essai' }), h('th', { text: 'Décision' }), h('th', { text: 'Analyse simulée' }), h('th', { text: 'Effets hypothétiques' })])]),
        h('tbody', {}, decisions.length ? decisions : [h('tr', {}, [h('td', { text: '—', attrs: { colspan: '4' } })])]),
      ]);

      const refs = h('div', { class: 'ui-list' });
      for (const id of situation.debrief.references) {
        const ref = data.references.find((r) => r.id === id);
        if (!ref) continue;
        refs.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: `${ref.authors} (${ref.year}) — ${ref.title}` }),
          h('p', { class: 'ui-small ui-muted', text: `${ref.publicationType} · ${ref.evidenceStrength} · population : ${ref.population}` }),
          ref.url
            ? h('a', { class: 'ui-link ui-small', text: ref.url, attrs: { href: ref.url, target: '_blank', rel: 'noopener noreferrer' } })
            : h('p', { class: 'ui-small', text: ref.doi }),
        ]));
      }

      const content = stack(
        h('p', { class: 'ui-muted', text: 'Cas construit pour l’exemple. Le débriefing distingue ce qui a été observé, les hypothèses, la décision, les effets simulés et les limites.' }),
        section('Faits observés', situation.debrief.faits),
        section('Hypothèses plausibles', situation.debrief.hypothesesPlausibles),
        h('section', { class: 'ui-item' }, [
          h('h3', { class: 'ui-panel__title', text: 'Décision prise et essais comparés' }), table,
          h('p', { class: 'ui-small', text: situation.debrief.decision }),
        ]),
        section('Effets simulés', situation.debrief.effetsSimules),
        section('Limites de l’intervention', situation.debrief.limites),
        section('Autres stratégies envisageables', situation.debrief.alternatives),
        h('section', { class: 'ui-item ui-note ui-note--science' }, [
          h('h3', { class: 'ui-panel__title', text: 'Conditions de transfert en classe réelle' }),
          h('p', { class: 'ui-prose', text: situation.debrief.conditionsTransfert }),
          h('ul', {}, situation.transposition.gestes.map((g) => h('li', { text: g }))),
        ]),
        section('Références scientifiques et institutionnelles', []),
        refs,
        section('Vos réponses réflexives', (record?.reflections ?? []).filter(Boolean).map((r, i) => `Q${i + 1} — ${r}`)),
        row(
          button('Recommencer la situation', () => screen.go('MissionScene', {
            situationId: situation.id, from: payload.from, room: payload.room, replayOf: situation.id,
          }), { variant: 'primary' }),
          button('Retour aux situations', () => screen.go('MissionSelectScene')),
          button('Bilan de formation', () => screen.go('BilanScene')),
          button('Retour', back, { variant: 'ghost' }),
        ),
      );
      root.append(screenShell(`Débriefing — ${situation.titre}`, 'Analyse argumentée, sans score ni classement', scroll('debrief-content', content)));
    });
  }
}
