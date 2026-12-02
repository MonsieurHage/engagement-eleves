import Phaser from 'phaser';
import { getGameData } from '../systems/context';
import {badge, button, h, row, screenShell, scroll, stack, showScreen} from '../ui/dom';
import type { Reference } from '../interfaces/types';

interface Payload { returnTo?: string }

const TYPE_LABELS: Record<string, string> = {
  meta_analyse: 'Méta-analyse', revue_systematique: 'Revue systématique',
  etude_experimentale: 'Étude expérimentale', etude_observationnelle: 'Étude observationnelle',
  modele_theorique: 'Modèle théorique', recommandation_professionnelle: 'Recommandation professionnelle',
  texte_reglementaire: 'Texte réglementaire',
};

export class LibraryScene extends Phaser.Scene {
  constructor() { super('LibraryScene'); }

  create(payload: Payload): void {
    const data = getGameData();
    showScreen(this, 'library', payload, (root, screen) => {
      const search = h('input', { class: 'ui-field', type: 'search', placeholder: 'Rechercher un auteur, un thème, un mot-clé…', attrs: { 'aria-label': 'Rechercher dans la bibliothèque' } });
      const tabs = h('div', { class: 'ui-tabs' });
      const list = h('div', { class: 'ui-list' });
      const types = ['Tous', ...new Set(data.references.map((r) => r.sourceType))];
      let filter = 'Tous';
      const renderList = (): void => {
        const query = search.value.toLocaleLowerCase('fr').trim();
        list.replaceChildren();
        const refs = data.references.filter((ref) => (filter === 'Tous' || ref.sourceType === filter) && (!query || JSON.stringify(ref).toLocaleLowerCase('fr').includes(query)));
        for (const ref of refs) list.append(this.referenceCard(ref));
        if (!refs.length) list.append(h('p', { class: 'ui-muted', text: 'Aucune référence ne correspond à cette recherche.' }));
      };
      for (const type of types) {
        tabs.append(button(TYPE_LABELS[type] ?? type, () => {
          filter = type;
          tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.textContent === (TYPE_LABELS[type] ?? type)));
          renderList();
        }, { variant: 'ghost' }));
      }
      tabs.querySelector('button')?.classList.add('is-active');
      search.addEventListener('input', renderList);
      renderList();

      const ret = (): void => screen.go(payload.returnTo && payload.returnTo !== 'TitleScene' ? payload.returnTo : 'TitleScene', payload.returnTo === 'RoomScene' ? { room: 'bibliotheque' } : {});
      const content = stack(
        h('div', { class: 'ui-note ui-note--veil', text: 'Chaque fiche précise le type de publication, la population, la méthodologie, les résultats, les limites, les conditions de généralisation et la date de vérification. Un DOI n’est pas une preuve universelle : les synthèses contradictoires sont signalées.' }),
        search, tabs, list,
        row(button('Retour', ret)),
      );
      root.append(screenShell('Bibliothèque scientifique', `${data.references.length} références vérifiées et textes officiels`, scroll('library-content', content)));
    });
  }

  private referenceCard(ref: Reference): HTMLElement {
    return h('article', { class: 'ui-item' }, [
      h('div', { class: 'ui-item__title', text: `${ref.authors} (${ref.year}). ${ref.title}` }),
      row(
        badge(TYPE_LABELS[ref.sourceType] ?? ref.sourceType, 'info'),
        badge(`Solidité : ${ref.evidenceStrength}`, ref.evidenceStrength === 'elevee' ? 'good' : 'warn'),
        badge(ref.fullTextAccessible ? 'Texte intégral accessible' : 'Texte intégral non accessible', ref.fullTextAccessible ? 'good' : 'muted'),
      ),
      h('dl', { class: 'ui-kv ui-small' }, [
        h('dt', { text: 'Type' }), h('dd', { text: ref.publicationType }),
        h('dt', { text: 'Population' }), h('dd', { text: ref.population }),
        h('dt', { text: 'Méthodologie' }), h('dd', { text: ref.methodology }),
        h('dt', { text: 'Résultats' }), h('dd', { text: ref.results.join(' ; ') }),
        h('dt', { text: 'Limites' }), h('dd', { text: ref.limits.join(' ; ') }),
        h('dt', { text: 'Généralisation' }), h('dd', { text: ref.generalization }),
        h('dt', { text: 'Implications' }), h('dd', { text: ref.implications }),
        h('dt', { text: 'Vérification' }), h('dd', { text: `${ref.verifiedAt} — ${ref.verificationMethod}. ${ref.fullTextNote}` }),
      ]),
      ref.url ? h('a', { class: 'ui-link ui-small', text: ref.url, attrs: { href: ref.url, target: '_blank', rel: 'noopener noreferrer' } }) : h('p', { class: 'ui-small', text: `DOI : ${ref.doi || 'non renseigné'}` }),
    ]);
  }
}
