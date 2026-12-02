import { describe, expect, it } from 'vitest';
import {
  applyEffects, completeSituation, createInitialState, ensureRecords,
  indicatorKey, progressSummary, recordDecision,
} from '../../src/simulation/engine';
import { DEFAULT_SETTINGS, type GameData, type StrategyOption } from '../../src/interfaces/types';

const data = {
  situations: [{ id: 'sit01', studentId: 'stu01', hypotheses: [] }],
  students: [{ id: 'stu01' }],
} as unknown as GameData;

const option: StrategyOption = {
  id: 'o1', label: 'Réduire la charge de la consigne', description: '', hypothesesCiblees: [],
  dimension: 'cognitif', effets: { entreeTache: 2, comprehensionBut: 1 },
  qualite: 'pertinente', conditions: '', limites: '', referenceIds: [],
  pourquoiAussiPertinente: '', essaisNecessaires: 2,
};

describe('moteur de simulation', () => {
  it('initialise dix indicateurs par élève sans mesure cérébrale', () => {
    const state = createInitialState({ name: 'Test' });
    ensureRecords(state, data);
    expect(state.settings).toEqual(DEFAULT_SETTINGS);
    expect(Object.keys(state.indicators)).toHaveLength(10);
    expect(state.indicators[indicatorKey('stu01', 'entreeTache')]).toBe(50);
    expect(JSON.stringify(state.indicators)).not.toMatch(/dopamine|cerveau/i);
  });

  it('produit des effets déterministes et bornés pour la même graine', () => {
    const first = createInitialState({ id: 'a' });
    const second = createInitialState({ id: 'a' });
    ensureRecords(first, data); ensureRecords(second, data);
    const a = applyEffects(first, 'stu01', option.effets, 'graine', { attenuate: true, rounds: 1 });
    const b = applyEffects(second, 'stu01', option.effets, 'graine', { attenuate: true, rounds: 1 });
    expect(a).toEqual(b);
    for (const effect of a) {
      expect(effect.after).toBeGreaterThanOrEqual(0);
      expect(effect.after).toBeLessThanOrEqual(100);
    }
  });

  it('conserve les essais successifs et le débriefing sans sanction', () => {
    const state = createInitialState({ id: 'b' });
    ensureRecords(state, data);
    recordDecision(state, 'sit01', 'stu01', option, 'profil:sit01');
    recordDecision(state, 'sit01', 'stu01', option, 'profil:sit01');
    completeSituation(state, 'sit01', ['Observation', '', 'Vérification']);
    const record = state.situationRecords.find((r) => r.id === 'sit01');
    expect(record?.decisions.map((d) => d.tour)).toEqual([1, 2]);
    expect(state.completedSituations).toEqual(['sit01']);
    expect(state.reflexions['sit01:q1']).toBe('Observation');
    expect(progressSummary(state, data).situations).toBe(1);
    expect(progressSummary(state, data).decisions).toBe(2);
  });
});
