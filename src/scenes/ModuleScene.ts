import Phaser from 'phaser';
import { getContext, getGameData, persist } from '../systems/context';
import { audio } from '../systems/audio';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';
import type { NeuroModule } from '../interfaces/types';

interface Payload { moduleId: string; returnTo?: string }

/** Schéma simplifié dessiné en SVG net (pas du pixel art), légendé et lisible. */
function schemaFigure(module: NeuroModule): HTMLElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 720 150');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', module.schema.legende);
  const steps = module.schema.etapes.slice(0, 5);
  steps.forEach((step, i) => {
    const x = 10 + i * 142;
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', String(x)); rect.setAttribute('y', '38');
    rect.setAttribute('width', '120'); rect.setAttribute('height', '62');
    rect.setAttribute('rx', '6');
    rect.setAttribute('fill', i % 2 ? '#284255' : '#7d3546');
    rect.setAttribute('stroke', '#eec783'); rect.setAttribute('stroke-width', '2');
    svg.append(rect);
    const label = document.createElementNS(NS, 'text');
    label.setAttribute('x', String(x + 60)); label.setAttribute('y', '74');
    label.setAttribute('text-anchor', 'middle'); label.setAttribute('fill', '#f7efd9');
    label.setAttribute('font-size', '13'); label.setAttribute('font-family', 'Atkinson Hyperlegible, sans-serif');
    label.textContent = step.length > 20 ? `${step.slice(0, 19)}…` : step;
    svg.append(label);
    if (i < steps.length - 1) {
      const arrow = document.createElementNS(NS, 'line');
      arrow.setAttribute('x1', String(x + 120)); arrow.setAttribute('y1', '69');
      arrow.setAttribute('x2', String(x + 140)); arrow.setAttribute('y2', '69');
      arrow.setAttribute('stroke', '#6fc3b4'); arrow.setAttribute('stroke-width', '3');
      svg.append(arrow);
    }
  });
  const caption = document.createElementNS(NS, 'text');
  caption.setAttribute('x', '10'); caption.setAttribute('y', '126');
  caption.setAttribute('fill', '#c0d1dc'); caption.setAttribute('font-size', '12');
  caption.setAttribute('font-family', 'Atkinson Hyperlegible, sans-serif');
  caption.textContent = `${module.schema.legende} — ${module.schema.balises.join(' · ')}`;
  svg.append(caption);
  const figure = h('div', { class: 'ui-figure' });
  figure.append(svg);
  return figure;
}

export class ModuleScene extends Phaser.Scene {
  constructor() { super('ModuleScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const state = getContext(this).state;
    const module = data.modules.find((m) => m.id === payload.moduleId) ?? data.modules[0];
    showScreen(this, 'module', payload, (root, screen) => {
      const selected = new Set<string>();
      const result = h('div', { class: 'ui-note', text: 'Sélectionnez une ou plusieurs réponses puis validez.' });
      const choices = h('div', { class: 'ui-list' });
      for (const choice of module.activite.choices) {
        choices.append(button(`○ ${choice.label}`, () => {
          if (selected.has(choice.id)) selected.delete(choice.id); else selected.add(choice.id);
          const index = module.activite.choices.findIndex((c) => c.id === choice.id);
          const b = choices.children[index] as HTMLButtonElement;
          b.textContent = `${selected.has(choice.id) ? '✓' : '○'} ${choice.label}`;
        }, { variant: 'choice', full: true }));
      }
      const validate = button('Valider mon analyse', () => {
        const correct = module.activite.choices.filter((c) => c.correct).map((c) => c.id);
        const ok = correct.length === selected.size && correct.every((id) => selected.has(id));
        result.textContent = `${ok ? 'Analyse correcte.' : 'Analyse à reprendre.'} ${module.activite.explication}`;
        for (const choice of module.activite.choices) {
          const index = module.activite.choices.findIndex((c) => c.id === choice.id);
          const b = choices.children[index] as HTMLButtonElement;
          b.textContent = `${choice.correct ? '✓' : '✗'} ${choice.label} — ${choice.feedback}`;
          b.disabled = true;
        }
        if (ok) {
          if (!state.modulesDone.includes(module.id)) state.modulesDone.push(module.id);
          state.modulesActivity[module.id] = true;
          void persist();
          audio.play('validate');
        } else audio.play('soft');
      }, { variant: 'primary' });

      const refs = h('div', { class: 'ui-list' });
      for (const id of module.referenceIds) {
        const ref = data.references.find((r) => r.id === id);
        if (!ref) continue;
        refs.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title ui-small', text: `${ref.authors} (${ref.year}) — ${ref.title}` }),
          ref.url ? h('a', { class: 'ui-link ui-small', text: ref.url, attrs: { href: ref.url, target: '_blank', rel: 'noopener noreferrer' } }) : h('p', { class: 'ui-small', text: ref.doi }),
        ]));
      }

      const ret = (): void => screen.go(payload.returnTo === 'RoomScene' ? 'RoomScene' : 'NeuroScene', payload.returnTo === 'RoomScene' ? { room: 'neuro' } : {});
      const content = stack(
        h('p', { class: 'ui-muted', text: module.resume }),
        h('h3', { class: 'ui-panel__title', text: 'Explication accessible' }),
        ...module.explication.map((p) => h('p', { class: 'ui-prose', text: p })),
        h('h3', { class: 'ui-panel__title', text: 'Schéma scientifique simplifié' }),
        schemaFigure(module),
        h('div', { class: 'ui-grid ui-grid--2' }, [
          h('div', { class: 'ui-item' }, [h('h4', { class: 'ui-item__title', text: 'Exemple scolaire' }), h('p', { class: 'ui-small', text: module.exempleScolaire })]),
          h('div', { class: 'ui-item ui-note ui-note--veil' }, [h('h4', { class: 'ui-item__title', text: 'Idée reçue' }), h('p', { class: 'ui-small', text: module.ideeRecue.affirmation }), h('p', { class: 'ui-small', text: module.ideeRecue.correction })]),
        ]),
        h('div', { class: 'ui-note ui-note--science' }, [
          h('h3', { class: 'ui-panel__title', text: `Stratégie concrète : ${module.strategie.titre}` }),
          h('ul', {}, module.strategie.gestes.map((g) => h('li', { text: g }))),
          h('p', { class: 'ui-small ui-muted', text: `Vigilance : ${module.strategie.vigilance}` }),
        ]),
        h('h3', { class: 'ui-panel__title', text: 'Activité interactive' }),
        h('p', { class: 'ui-small', text: module.activite.consigne }),
        choices, validate, result,
        h('h3', { class: 'ui-panel__title', text: 'Références' }), refs,
        row(badge(`${module.duree}`, 'muted'), button('Retour', ret)),
      );
      root.append(screenShell(`${module.numero}. ${module.titre}`, 'Laboratoire des neurosciences — module interactif', scroll('module-content', content)));
    });
  }
}
