import type {
  GameData, ModulesData, Neuromyth, ProfessionalTool, ProgressData,
  ReferencesData, RewardsData, Room, Situation, Student, StudentDialogue,
} from '../interfaces/types';

const BASE = import.meta.env.BASE_URL || './';

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Ressource introuvable : ${url} (${response.status})`);
  const text = await response.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`${url} ne contient pas de JSON valide (données non copiées ?)`);
  }
}

export const dataUrl = (path: string): string => `${BASE}data/${path}`;
export const assetUrl = (path: string): string => `${BASE}assets/${path}`;

/** Tous les scénarios sont chargés à l'exécution : aucun contenu pédagogique codé en dur. */
export async function loadGameData(onProgress?: (message: string, ratio: number) => void): Promise<GameData> {
  const steps: [string, () => Promise<unknown>][] = [
    ['Lecture des profils d’élèves…', () => fetchJson<Student[]>(dataUrl('students/students.json'))],
    ['Lecture des dialogues…', () => fetchJson<StudentDialogue[]>(dataUrl('dialogues/dialogues.json'))],
    ['Lecture des situations professionnelles…', () => fetchJson<{ situations: Situation[] }>(dataUrl('situations/situations.json'))],
    ['Lecture des modules de neurosciences…', () => fetchJson<ModulesData>(dataUrl('modules/modules.json'))],
    ['Lecture de l’activité Science ou neuromythe ?…', () => fetchJson<Neuromyth[]>(dataUrl('neuromyths/neuromyths.json'))],
    ['Lecture du simulateur de renforcements…', () => fetchJson<RewardsData>(dataUrl('rewards/rewards.json'))],
    ['Lecture de la boîte à outils…', () => fetchJson<{ outils: ProfessionalTool[] }>(dataUrl('tools/tools.json'))],
    ['Vérification de la bibliothèque scientifique…', () => fetchJson<ReferencesData>(dataUrl('references/references.json'))],
    ['Lecture des indicateurs de simulation…', () => fetchJson<ProgressData>(dataUrl('progress/progress.json'))],
    ['Lecture des environnements…', () => fetchJson<{ salles: Room[] }>(dataUrl('rooms/rooms.json'))],
    ['Lecture du manifeste graphique…', () => fetchJson<Record<string, unknown>>(assetUrl('manifest.json'))],
  ];
  const results: unknown[] = [];
  for (let i = 0; i < steps.length; i += 1) {
    onProgress?.(steps[i][0], (i + 1) / steps.length);
    results.push(await steps[i][1]());
  }
  const [students, dialogues, situations, modules, neuromyths, rewards, tools, references, progress, rooms, manifest] = results as [
    Student[], StudentDialogue[], { situations: Situation[] }, ModulesData, Neuromyth[], RewardsData,
    { outils: ProfessionalTool[] }, ReferencesData, ProgressData, { salles: Room[] }, Record<string, unknown>,
  ];
  return {
    students, dialogues, situations: situations.situations, modules: modules.modules,
    neuromyths, rewards, tools: tools.outils, references: references.references,
    progress, rooms: rooms.salles, manifest,
  };
}
