import {
  DEFAULT_SETTINGS, INDICATORS, type GameData, type IndicatorId, type SaveState,
  type SimEffects, type SituationRecord, type StrategyOption, type ProfileMeta,
} from '../interfaces/types';

/**
 * Moteur de simulation pédagogique.
 * Les dix indicateurs sont des HYPOTHÈSES DE CONCEPTION : ils décrivent une
 * dynamique de situation construite pour l’exemple, jamais une mesure neuropsychologique réelle.
 * Les effets ne sont ni mécaniques ni systématiquement positifs : ils dépendent
 * du contexte, du nombre d'essais et d'une variation déterministe reproductible.
 */

export function indicatorKey(studentId: string, indicator: IndicatorId): string {
  return `${studentId}:${indicator}`;
}

export function createInitialState(meta?: Partial<ProfileMeta>): SaveState {
  const now = new Date().toISOString();
  return {
    version: 1,
    profileId: meta?.id ?? `invite-${Date.now().toString(36)}`,
    profileName: meta?.name ?? 'Enseignant',
    avatar: meta?.avatar ?? 'teacher_f',
    createdAt: now,
    updatedAt: now,
    currentRoom: 'ulis',
    situationRecords: [],
    completedSituations: [],
    modulesDone: [],
    modulesActivity: {},
    neuromythsDone: [],
    rewardScenariosDone: [],
    indicators: {},
    reflexions: {},
    actionPlan: [],
    savedTools: [],
    settings: { ...DEFAULT_SETTINGS, keys: { ...DEFAULT_SETTINGS.keys } },
    flags: { guideLu: false, bilanVu: false },
  };
}

export function ensureRecords(state: SaveState, data: GameData): void {
  for (const situation of data.situations) {
    if (!state.situationRecords.some((r) => r.id === situation.id)) {
      state.situationRecords.push({
        id: situation.id, studentId: situation.studentId, startedAt: '',
        observationsVues: [], infosVues: [], hypothèsesChoisies: [], decisions: [], reflections: [],
      });
    }
  }
  for (const student of data.students) {
    for (const indicator of INDICATORS) {
      const key = indicatorKey(student.id, indicator);
      if (state.indicators[key] === undefined) state.indicators[key] = 50;
    }
  }
}

export function getRecord(state: SaveState, situationId: string): SituationRecord | undefined {
  return state.situationRecords.find((r) => r.id === situationId);
}

export function startSituation(state: SaveState, situationId: string, studentId: string, replayOf?: string): SituationRecord {
  let record = getRecord(state, situationId);
  if (!record) {
    record = {
      id: situationId, studentId, startedAt: new Date().toISOString(),
      observationsVues: [], infosVues: [], hypothèsesChoisies: [], decisions: [], reflections: [], replayOf,
    };
    state.situationRecords.push(record);
  }
  return record;
}

/** Variation déterministe, parfois atténuée ou nulle : évite les effets mécaniques. */
function hashMod(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export interface AppliedEffect {
  indicator: IndicatorId;
  before: number;
  after: number;
  delta: number;
  note: string;
}

export function applyEffects(
  state: SaveState, studentId: string, effects: SimEffects, seed: string,
  options: { attenuate?: boolean; rounds?: number } = {},
): AppliedEffect[] {
  const results: AppliedEffect[] = [];
  for (const [name, raw] of Object.entries(effects) as [IndicatorId, number][]) {
    const key = indicatorKey(studentId, name);
    const before = state.indicators[key] ?? 50;
    const noise = hashMod(`${seed}:${name}`);
    let delta = raw;
    // Une décision isolée ne suffit pas toujours : premiers essais atténués.
    if (options.attenuate && (options.rounds ?? 1) < 2) delta *= 0.6;
    if (noise < 0.18) delta = 0;                    // effet non observé lors de cet essai
    else if (noise > 0.88 && delta > 0) delta += 1;  // effet inattendu plus net
    const after = Math.max(0, Math.min(100, Math.round(before + delta * 6)));
    state.indicators[key] = after;
    results.push({
      indicator: name, before, after, delta: after - before,
      note: delta === 0 ? 'Aucun changement observable lors de cet essai.' : 'Variation simulée, à confirmer par l’observation.',
    });
  }
  return results;
}

export function recordDecision(
  state: SaveState, situationId: string, studentId: string, option: StrategyOption, seed: string,
): AppliedEffect[] {
  const record = startSituation(state, situationId, studentId);
  const tour = record.decisions.length + 1;
  const rounds = option.essaisNecessaires ?? 1;
  const effects = applyEffects(state, studentId, option.effets, `${seed}:${option.id}:${tour}`, {
    attenuate: rounds > 1, rounds: tour,
  });
  record.decisions.push({
    optionId: option.id, label: option.label, qualite: option.qualite, tour, effets: option.effets,
  });
  return effects;
}

export function applyDeferredEffects(state: SaveState, situationId: string, studentId: string, option: StrategyOption, seed: string): AppliedEffect[] {
  if (!option.effetsDiffers) return [];
  return applyEffects(state, studentId, option.effetsDiffers.effets, `${seed}:${situationId}:${option.id}:differe`, { attenuate: true, rounds: 1 });
}

export function completeSituation(state: SaveState, situationId: string, reflections: string[]): void {
  const record = startSituation(state, situationId, '');
  record.completedAt = new Date().toISOString();
  record.reflections = reflections;
  if (!state.completedSituations.includes(situationId)) state.completedSituations.push(situationId);
  for (const [index, value] of reflections.entries()) {
    if (value.trim()) state.reflexions[`${situationId}:q${index + 1}`] = value.trim();
  }
}

export function progressSummary(state: SaveState, data: GameData): {
  situations: number; modules: number; neuromyths: number; tools: number; decisions: number; stars: string[];
} {
  const decisions = state.situationRecords.reduce((sum, r) => sum + r.decisions.length, 0);
  const obstacles = state.situationRecords.flatMap((r) => {
    const situation = data.situations.find((s) => s.id === r.id);
    return situation ? situation.hypotheses.filter((h) => r.hypothèsesChoisies.includes(h.id)).map((h) => h.texte) : [];
  });
  return {
    situations: state.completedSituations.length,
    modules: state.modulesDone.length,
    neuromyths: state.neuromythsDone.length,
    tools: state.savedTools.length,
    decisions,
    stars: [...new Set(obstacles)].slice(0, 12),
  };
}

export function indicatorLabel(data: GameData, id: IndicatorId): string {
  return data.progress.indicateurs.find((i) => i.id === id)?.nom ?? id;
}
