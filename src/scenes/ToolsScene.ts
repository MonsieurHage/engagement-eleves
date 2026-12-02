import Phaser from 'phaser';
import { getContext, getGameData, persist } from '../systems/context';
import { downloadText, exportToolHtml } from '../storage/save';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';
import type { ProfessionalTool } from '../interfaces/types';

interface Payload { returnTo?: string; toolId?: string; room?: string }

function printHtml(html: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank', 'noopener');
  if (win) win.addEventListener('load', () => win.print());
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export class ToolsScene extends Phaser.Scene {
  constructor() { super('ToolsScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    const state = getContext(this).state;
    showScreen(this, 'tools', payload, (root, screen) => {
      const detail = h('div', { class: 'ui-stack' });
      const values: Record<string, string> = {};

      const renderTool = (tool: ProfessionalTool): void => {
        for (const key of Object.keys(values)) delete values[key];
        const saved = state.savedTools.find((s) => s.toolId === tool.id);
        if (saved) Object.assign(values, saved.values);
        detail.replaceChildren();
        const fields = h('div', { class: 'ui-stack' });
        for (const section of tool.sections) {
          fields.append(h('div', { class: 'ui-item' }, [
            h('h3', { class: 'ui-item__title', text: section.titre }),
            h('p', { class: 'ui-small ui-muted', text: section.description }),
            ...section.champs.map((field) => {
              const id = `${tool.id}:${field.id}`;
              const input = h('textarea', {
                class: 'ui-textarea', attrs: { placeholder: field.exemple, 'aria-label': field.label, rows: '2' },
                on: { input: (event: Event) => { values[id] = (event.target as HTMLTextAreaElement).value; } },
              });
              input.value = values[id] ?? '';
              return h('div', {}, [
                h('label', { class: 'ui-label', text: `${field.label} — ${field.indication}` }),
                input,
              ]);
            }),
          ]));
        }
        detail.append(
          h('p', { class: 'ui-muted', text: tool.description }),
          h('p', { class: 'ui-small', text: `Usage : ${tool.usage}` }),
          badge(tool.categorie, 'muted'),
          fields,
          row(
            button('Voir le modèle complété', () => {
              const example = h('div', { class: 'ui-note ui-note--science' }, [
                h('h3', { class: 'ui-panel__title', text: tool.modeleRempli.titre }),
                h('ul', {}, tool.modeleRempli.lignes.map((l) => h('li', { text: l }))),
              ]);
              detail.append(example);
            }),
            button('Imprimer le modèle complété', () => printHtml(exportToolHtml(tool.modeleRempli.titre, tool.modeleRempli.lignes))),
            button('Imprimer ma fiche', () => printHtml(exportToolHtml(tool.titre, Object.entries(values).map(([k, v]) => `${k} : ${v || '(vide)'}`)))),
            button('Exporter mes saisies (.json)', () => {
              const existing = state.savedTools.find((s) => s.toolId === tool.id);
              if (existing) existing.values = { ...values };
              else state.savedTools.push({ toolId: tool.id, values: { ...values }, date: new Date().toISOString() });
              void persist();
              downloadText(`${tool.id}-saisies.json`, JSON.stringify({ outil: tool.titre, valeurs: values }, null, 2));
            }),
          ),
        );
      };

      const list = h('div', { class: 'ui-list' });
      for (const tool of data.tools) {
        const openBtn = button('Ouvrir l’outil', () => renderTool(tool), { variant: 'ghost', full: true });
        openBtn.addEventListener('click', () => {
          list.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
          openBtn.classList.add('is-active');
        });
        list.append(h('div', { class: 'ui-item' }, [
          h('div', { class: 'ui-item__title', text: tool.titre }),
          h('p', { class: 'ui-small ui-muted', text: tool.description.slice(0, 160) }),
          openBtn,
        ]));
      }
      const first = payload.toolId ? data.tools.find((t) => t.id === payload.toolId) : undefined;
      renderTool(first ?? data.tools[0]);
      list.querySelector('button')?.classList.add('is-active');

      const ret = (): void => screen.go(payload.returnTo === 'RoomScene' ? 'RoomScene' : payload.returnTo === 'TitleScene' ? 'TitleScene' : 'TitleScene', payload.returnTo === 'RoomScene' ? { room: payload.room } : {});
      const content = stack(
        h('p', { class: 'ui-muted', text: 'Quinze outils directement réutilisables, proposés en version vierge et en exemple complété. Impression et export locaux, sans compte.' }),
        h('div', { class: 'ui-grid ui-grid--2' }, [scroll('tools-list ui-list', list), scroll('tools-detail', detail)]),
        row(button('Retour', ret)),
      );
      root.append(screenShell('Boîte à outils professionnelle', 'Fiches, grilles et modèles adaptables au PPS', scroll('tools-content', content)));
    });
  }
}
