import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INDICATORS, type Room, type Situation, type Student } from '../../src/interfaces/types';

function json<T>(path: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), 'data', path), 'utf8')) as T;
}

function textFiles(dir: string): string[] {
  const full = resolve(process.cwd(), dir);
  return readdirSync(full, { withFileTypes: true }).flatMap((entry) => {
    const path = join(full, entry.name);
    if (entry.isDirectory()) return textFiles(path);
    return /\.(ts|json|md|html|css)$/.test(entry.name) ? [path] : [];
  });
}

describe('cohérence des données pédagogiques', () => {
  it('livre les effectifs attendus', () => {
    expect(json<Student[]>('students/students.json')).toHaveLength(20);
    expect(json<{ situations: Situation[] }>('situations/situations.json').situations).toHaveLength(18);
    expect(json<{ modules: unknown[] }>('modules/modules.json').modules).toHaveLength(8);
    expect(json<{ outils: unknown[] }>('tools/tools.json').outils).toHaveLength(15);
    expect(json<unknown[]>('neuromyths/neuromyths.json')).toHaveLength(9);
    expect(json<unknown[]>('dialogues/dialogues.json')).toHaveLength(20);
  });

  it('numérote les situations de 1 à 18 dans l’ordre de l’index', () => {
    const situations = json<{ situations: Situation[] }>('situations/situations.json').situations;
    const order = json<{ order: string[] }>('index.json').order;
    expect(situations.map((s) => s.id)).toEqual(order);
    expect(situations.map((s) => s.numero)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
  });

  it('garantit un choix réel dans chaque situation, sans réponse unique imposée', () => {
    const situations = json<{ situations: Situation[] }>('situations/situations.json').situations;
    for (const situation of situations) {
      expect(situation.options).toHaveLength(4);
      expect(situation.options.filter((o) => o.qualite === 'pertinente').length).toBeGreaterThanOrEqual(2);
      expect(situation.questionsReflexives).toHaveLength(3);
      expect(situation.faitsObservables.length).toBeGreaterThanOrEqual(3);
      expect(situation.hypotheses.some((h) => h.plausibilite === 'faible')).toBe(true);
      expect(situation.debrief.limites.length).toBeGreaterThan(0);
      for (const option of situation.options) {
        for (const [key, value] of Object.entries(option.effets)) {
          expect(INDICATORS).toContain(key);
          expect(value).toBeGreaterThanOrEqual(-2);
          expect(value).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it('ne mobilise que des références présentes dans la bibliothèque', () => {
    const references = json<{ references: { id: string }[] }>('references/references.json').references;
    const ids = new Set(references.map((ref) => ref.id));
    const situations = json<{ situations: Situation[] }>('situations/situations.json').situations;
    const used = situations.flatMap((s) => [
      ...s.hypotheses.flatMap((h) => h.referenceIds),
      ...s.options.flatMap((o) => o.referenceIds),
      ...s.debrief.references,
    ]);
    expect(used.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('ne présente aucune mesure neuropsychologique comme un indicateur du jeu', () => {
    const scenarios = JSON.stringify(json('situations/situations.json')) + JSON.stringify(json('modules/modules.json'));
    expect(scenarios).not.toMatch(/taux de dopamine|niveau cérébral|potentiel neurologique/i);
    const avertissement = json<{ avertissement: string }>('progress/progress.json').avertissement;
    expect(avertissement).toMatch(/ne sont ni des mesures neuropsychologiques/);
    expect(avertissement).toMatch(/Aucun indicateur ne mesure/);
  });

  it('n’utilise aucun terme proscrit dans les textes visibles', () => {
    const files = [...textFiles('data'), ...textFiles('src'), ...textFiles('docs'), resolve(process.cwd(), 'README.md')];
    const forbidden = /\b(simulacres?|fictifs?|fictives?)\b/i;
    const offenders = files.filter((path) => forbidden.test(readFileSync(path, 'utf8')));
    expect(offenders.map((path) => relative(process.cwd(), path))).toEqual([]);
  });

  it('couvre les sept environnements et les huit modules', () => {
    const rooms = json<{ salles: Room[] }>('rooms/rooms.json').salles;
    const situations = json<{ situations: Situation[] }>('situations/situations.json').situations;
    const modules = json<{ modules: { id: string }[] }>('modules/modules.json').modules;
    expect(rooms.map((r) => r.id).sort()).toEqual(['bibliotheque', 'classe', 'neuro', 'professeurs', 'regulation', 'techno', 'ulis']);
    expect(new Set(situations.map((s) => s.lieu)).size).toBe(7);
    expect(modules.map((m) => m.id)).toEqual(['neu1', 'neu2', 'neu3', 'neu4', 'neu5', 'neu6', 'neu7', 'neu8']);
  });

  it('définit la salle de regroupement ULIS comme un appui, pas une classe de substitution', () => {
    const rooms = json<{ salles: Room[] }>('rooms/rooms.json').salles;
    const ulis = rooms.find((room) => room.id === 'ulis');
    expect(ulis).toBeDefined();
    expect(ulis?.sousTitre).toMatch(/appui/i);
    expect(ulis?.description).toMatch(/classe de référence/i);
    expect(ulis?.description).toMatch(/PPS/);
    expect(ulis?.description).toMatch(/concertation/i);
    expect(ulis?.hotspots.map((hotspot) => hotspot.label)).toEqual(expect.arrayContaining([
      'Coin regroupement',
      'Matériel adapté',
      "Repères d'auto-régulation",
      'Fiche de la salle ULIS',
    ]));
    const definition = ulis?.definition;
    expect(definition).toBeDefined();
    expect(definition?.essentiel).toMatch(/classe de référence/i);
    expect(definition?.essentiel).toMatch(/temps ciblés/i);
    expect(definition?.ceNestPas.length).toBeGreaterThanOrEqual(3);
    expect(definition?.ceNestPas.join(' ')).toMatch(/punition/i);
    expect(definition?.sections.map((section) => section.titre)).toEqual(expect.arrayContaining([
      'Qui est accueilli, et sur quelle base ?',
      'Comment se décident les modalités ?',
    ]));
    expect(definition?.sections.map((section) => section.texte).join(' ')).toMatch(/MDPH/);
    expect(definition?.sections.map((section) => section.texte).join(' ')).toMatch(/CDAPH/);
    expect(definition?.sections.map((section) => section.texte).join(' ')).toMatch(/concertation/i);
    expect(definition?.reperes).toEqual(expect.arrayContaining(['Classe de référence', 'PPS', 'Concertation']));
    for (const hotspot of ulis?.hotspots ?? []) {
      expect(hotspot.x).toBeGreaterThanOrEqual(0);
      expect(hotspot.y).toBeGreaterThanOrEqual(0);
      expect(hotspot.x + hotspot.width).toBeLessThanOrEqual(640);
      expect(hotspot.y + hotspot.height).toBeLessThanOrEqual(360);
    }
  });
});
