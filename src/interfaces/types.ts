/**
 * Types partagés entre le moteur de jeu, la simulation pédagogique et les ressources documentaires.
 * Tous les scénarios sont chargés depuis des JSON : aucun contenu pédagogique n'est codé en dur dans les scènes.
 * Les valeurs numériques de simulation sont des HYPOTHÈSES DE CONCEPTION, jamais des mesures neuropsychologiques.
 */

export type DimensionEngagement = 'comportemental' | 'emotionnel' | 'cognitif' | 'initiative';
export type SourceType =
  | 'meta_analyse'
  | 'revue_systematique'
  | 'etude_experimentale'
  | 'etude_observationnelle'
  | 'modele_theorique'
  | 'recommandation_professionnelle'
  | 'texte_reglementaire';
export type EvidenceStrength = 'elevee' | 'moderee' | 'faible' | 'prescription' | 'non_verifiee';

export interface Reference {
  id: string;
  authors: string;
  year: number | string;
  title: string;
  doi: string;
  url: string;
  sourceType: SourceType;
  evidenceStrength: EvidenceStrength;
  publicationType: string;
  population: string;
  methodology: string;
  results: string[];
  limits: string[];
  generalization: string;
  implications: string;
  fullTextAccessible: boolean;
  fullTextNote: string;
  verifiedAt: string;
  verificationMethod: string;
  tags: string[];
}

export interface ReferencesData {
  verifiedAt: string;
  noteGenerale: string;
  references: Reference[];
}

export interface Student {
  id: string;
  name: string;
  index: number;
  classeReference: string;
  sprite: string;
  portrait: string;
  acquis: string[];
  centresInteret: string[];
  ressourcesPersonnelles: string[];
  strategiesMaitrisees: string[];
  besoinsAccompagnement: string[];
  difficultesContextuelles: { contexte: string; difficulté: string }[];
  preferencesExprimees: string[];
  experiencesScolaires: string[];
  accompagnements: string[];
  voix: string;
  reactions: { encouragement: string; frustration: string; aide: string; reussite: string };
  avertissement: string;
}

export interface DialogueLine {
  enseignant: string;
  eleve: string;
}
export interface DialogueTopic {
  id: string;
  question: string;
  reponse: string;
  suite: string;
}
export interface StudentDialogue {
  studentId: string;
  accueil: string;
  sujets: DialogueTopic[];
  reactionPositive: string;
  reactionCritique: string;
}

/** Dix indicateurs de simulation. Aucun ne désigne une mesure cérébrale. */
export type IndicatorId =
  | 'entreeTache'
  | 'comprehensionBut'
  | 'mobilisation'
  | 'perseverance'
  | 'qualiteProduction'
  | 'usageAides'
  | 'demandeAide'
  | 'participationSociale'
  | 'expressionBesoins'
  | 'autonomie';

export const INDICATORS: IndicatorId[] = [
  'entreeTache', 'comprehensionBut', 'mobilisation', 'perseverance', 'qualiteProduction',
  'usageAides', 'demandeAide', 'participationSociale', 'expressionBesoins', 'autonomie',
];

export type SimEffects = Partial<Record<IndicatorId, number>>;
export type OptionQuality = 'pertinente' | 'partielle' | 'risquee';

export interface ObservationFact {
  id: string;
  texte: string;
  dimension: DimensionEngagement;
  source: 'observation' | 'production' | 'dialogue' | 'environnement';
}

export interface ExtraInfo {
  id: string;
  titre: string;
  texte: string;
  source: string;
}

export interface Hypothesis {
  id: string;
  texte: string;
  dimension: DimensionEngagement;
  plausibilite: 'forte' | 'moderee' | 'faible';
  referenceIds: string[];
}

export interface StrategyOption {
  id: string;
  label: string;
  description: string;
  hypothesesCiblees: string[];
  dimension: DimensionEngagement;
  effets: SimEffects;
  effetsDiffers?: { delai: string; effets: SimEffects; note: string };
  qualite: OptionQuality;
  conditions: string;
  limites: string;
  referenceIds: string[];
  /** Plusieurs stratégies peuvent être pertinentes : ce champ évite le choix unique. */
  pourquoiAussiPertinente: string;
  essaisNecessaires?: number;
}

export interface AdjustmentOption {
  id: string;
  label: string;
  description: string;
  effets: SimEffects;
  qualite: OptionQuality;
  referenceIds: string[];
}

export interface Situation {
  id: string;
  numero: number;
  titre: string;
  lieu: string;
  studentId: string;
  dureeEstimee: string;
  contexte: string;
  objectifProfessionnel: string;
  faitsObservables: ObservationFact[];
  informationsComplementaires: ExtraInfo[];
  dialogue: DialogueLine[];
  hypotheses: Hypothesis[];
  options: StrategyOption[];
  miseEnOeuvre: { narration: string[]; signalSimule: string };
  consequence: { courtTerme: string; moyenTerme: string; variationIndicateurs: { id: IndicatorId; valeur: number; commentaire: string }[] };
  ajustement: { introduction: string; options: AdjustmentOption[] };
  apportScientifique: { texte: string; schema: string; referenceIds: string[] };
  transposition: { principe: string; gestes: string[]; conditions: string; indicateurs: string[] };
  debrief: {
    faits: string[];
    hypothesesPlausibles: string[];
    decision: string;
    effetsSimules: string[];
    limites: string[];
    alternatives: string[];
    references: string[];
    conditionsTransfert: string;
  };
  questionsReflexives: [string, string, string];
  tags: string[];
  modulesIds: string[];
}

export interface SituationsData {
  version: number;
  situations: Situation[];
}

export interface ActivityChoice {
  id: string;
  label: string;
  correct: boolean;
  feedback: string;
}
export interface InteractiveActivity {
  consigne: string;
  type: 'choix' | 'multi-choix' | 'classement';
  choices: ActivityChoice[];
  explication: string;
}

export interface NeuroModule {
  id: string;
  numero: number;
  titre: string;
  resume: string;
  explication: string[];
  schema: { legende: string; etapes: string[]; balises: string[] };
  exempleScolaire: string;
  ideeRecue: { affirmation: string; correction: string };
  strategie: { titre: string; gestes: string[]; vigilance: string };
  activite: InteractiveActivity;
  referenceIds: string[];
  duree: string;
}

export interface ModulesData {
  version: number;
  modules: NeuroModule[];
}

export interface Neuromyth {
  id: string;
  affirmation: string;
  verdict: 'neuromythe' | 'a_nuancer';
  erreurRaisonnement: string;
  connaissanceEtayee: string;
  consequencesClasse: string;
  articleRefute: string;
  referenceIds: string[];
}

export interface RewardModality {
  id: string;
  nom: string;
  categorie: string;
  description: string;
  mecanisme: string;
  beneficesPossibles: string[];
  risques: string[];
  conditions: string[];
  indicatoursSurveiller: string[];
  nonNegociable: string;
  referenceIds: string[];
}
export interface RewardScenario {
  id: string;
  titre: string;
  situation: string;
  objectif: string;
  modalities: string[];
  question: string;
  reponsesAttendues: string[];
  referenceIds: string[];
}
export interface RewardsData {
  introduction: string;
  principes: string[];
  modalities: RewardModality[];
  scenarios: RewardScenario[];
  gardeFous: string[];
}

export interface ToolField {
  id: string;
  label: string;
  indication: string;
  exemple: string;
  type: 'texte' | 'case' | 'echelle' | 'date';
}
export interface ToolSection {
  titre: string;
  description: string;
  champs: ToolField[];
}
export interface ProfessionalTool {
  id: string;
  titre: string;
  categorie: string;
  description: string;
  usage: string;
  sections: ToolSection[];
  modeleRempli: { titre: string; lignes: string[] };
  referenceIds: string[];
}
export interface ToolsData {
  version: number;
  outils: ProfessionalTool[];
}

export interface IndicatorDefinition {
  id: IndicatorId;
  nom: string;
  definition: string;
  observables: string[];
  nonMesure: string;
}
export interface ProgressData {
  avertissement: string;
  echelle: { valeur: number; label: string }[];
  indicateurs: IndicatorDefinition[];
  jalons: { id: string; titre: string; condition: string; message: string }[];
}

export type RoomId = 'ulis' | 'classe' | 'techno' | 'professeurs' | 'regulation' | 'neuro' | 'bibliotheque';
export interface RoomHotspot {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  action: { type: 'situation' | 'module' | 'tool' | 'room' | 'info' | 'roominfo' | 'rewards' | 'neuromyth' | 'gallery' | 'bilan'; target?: string };
  description: string;
}
export interface RoomDefinitionSection {
  titre: string;
  texte: string;
}
/** Fiche de présentation facultative : contenu éditorial affiché dans RoomDefinitionScene. */
export interface RoomDefinition {
  essentiel: string;
  ceNestPas: string[];
  sections: RoomDefinitionSection[];
  reperes: string[];
}
export interface RoomNpc {
  studentId: string;
  x: number;
  y: number;
  pose: 'sit' | 'sit-write' | 'sit-talk' | 'debout';
}
export interface Room {
  id: RoomId;
  titre: string;
  sousTitre: string;
  description: string;
  ambience: string;
  definition?: RoomDefinition;
  image: string;
  hotspots: RoomHotspot[];
  npcs: RoomNpc[];
  situationIds: string[];
}
export interface RoomsData {
  version: number;
  salles: Room[];
}

export interface Settings {
  music: boolean;
  sfx: boolean;
  textScale: number;
  reducedMotion: boolean;
  fullscreen: boolean;
  contextualHints: boolean;
  showStartupGuide: boolean;
  keys: Record<string, string>;
}
export const DEFAULT_SETTINGS: Settings = {
  music: true,
  sfx: true,
  textScale: 1,
  reducedMotion: false,
  fullscreen: false,
  contextualHints: true,
  showStartupGuide: true,
  keys: { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', interact: 'E', pause: 'ESC', help: 'H' },
};

export interface SituationRecord {
  id: string;
  studentId: string;
  startedAt: string;
  completedAt?: string;
  observationsVues: string[];
  infosVues: string[];
  hypothèsesChoisies: string[];
  decisions: { optionId: string; label: string; qualite: OptionQuality; tour: number; effets: SimEffects }[];
  ajustementId?: string;
  reflections: string[];
  replayOf?: string;
}

export interface ActionPlanGoal {
  id: string;
  titre: string;
  situation: string;
  objectif: string;
  amenagements: string;
  indicateurs: string;
  reevaluation: string;
}

export interface SaveState {
  version: 1;
  profileId: string;
  profileName: string;
  avatar: 'teacher_f' | 'teacher_m';
  createdAt: string;
  updatedAt: string;
  currentRoom: RoomId;
  situationRecords: SituationRecord[];
  completedSituations: string[];
  modulesDone: string[];
  modulesActivity: Record<string, boolean>;
  neuromythsDone: string[];
  rewardScenariosDone: string[];
  indicators: Record<string, number>;
  reflexions: Record<string, string>;
  actionPlan: ActionPlanGoal[];
  savedTools: { toolId: string; values: Record<string, string>; date: string }[];
  settings: Settings;
  flags: Record<string, boolean | number | string>;
}

export interface ProfileMeta {
  id: string;
  name: string;
  avatar: 'teacher_f' | 'teacher_m';
  createdAt: string;
  updatedAt: string;
}

export interface GameData {
  students: Student[];
  dialogues: StudentDialogue[];
  situations: Situation[];
  modules: NeuroModule[];
  neuromyths: Neuromyth[];
  rewards: RewardsData;
  tools: ProfessionalTool[];
  references: Reference[];
  progress: ProgressData;
  rooms: Room[];
  manifest: Record<string, unknown>;
}
