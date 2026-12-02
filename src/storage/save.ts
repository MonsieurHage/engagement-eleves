import { DEFAULT_SETTINGS, type GameData, type ProfileMeta, type SaveState, type Settings } from '../interfaces/types';

/** Sauvegarde locale : IndexedDB, repli localStorage. Aucun compte, aucun serveur. */
const DB_NAME = 'engagement-eleves';
const DB_VERSION = 1;
const LS_PREFIX = 'engagement-eleves:';
const LAST_PROFILE_KEY = `${LS_PREFIX}last-profile`;

/** Dernier profil utilisé : retrouve la sauvegarde après un rechargement ou une réouverture. */
export function rememberProfile(id: string): void {
  try { localStorage.setItem(LAST_PROFILE_KEY, id); } catch { /* stockage indisponible */ }
}

export function lastProfileId(): string | null {
  try { return localStorage.getItem(LAST_PROFILE_KEY); } catch { return null; }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('profiles')) db.createObjectStore('profiles', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves', { keyPath: 'profileId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function idb<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then((db) => new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = run(tx.objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  }));
}

function lsProfiles(): ProfileMeta[] {
  try { return JSON.parse(localStorage.getItem(`${LS_PREFIX}profiles`) ?? '[]') as ProfileMeta[]; }
  catch { return []; }
}

export async function listProfiles(): Promise<ProfileMeta[]> {
  if (typeof indexedDB === 'undefined') return lsProfiles();
  try {
    return (await idb<ProfileMeta[]>('profiles', 'readonly', (s) => s.getAll()))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch { return lsProfiles(); }
}

export async function saveState(state: SaveState): Promise<void> {
  state.updatedAt = new Date().toISOString();
  const meta: ProfileMeta = {
    id: state.profileId, name: state.profileName, avatar: state.avatar,
    createdAt: state.createdAt, updatedAt: state.updatedAt,
  };
  if (typeof indexedDB === 'undefined') {
    localStorage.setItem(`${LS_PREFIX}profiles`, JSON.stringify([...lsProfiles().filter((p) => p.id !== meta.id), meta]));
    localStorage.setItem(`${LS_PREFIX}save:${meta.id}`, JSON.stringify(state));
    return;
  }
  try {
    await idb('profiles', 'readwrite', (s) => s.put(meta));
    await idb('saves', 'readwrite', (s) => s.put(state));
  } catch {
    localStorage.setItem(`${LS_PREFIX}profiles`, JSON.stringify([...lsProfiles().filter((p) => p.id !== meta.id), meta]));
    localStorage.setItem(`${LS_PREFIX}save:${meta.id}`, JSON.stringify(state));
  }
}

export function normalizeSettings(value: Partial<Settings> | undefined): Settings {
  return { ...DEFAULT_SETTINGS, ...(value ?? {}), keys: { ...DEFAULT_SETTINGS.keys, ...(value?.keys ?? {}) } };
}

export async function loadState(profileId: string): Promise<SaveState | null> {
  let state: SaveState | null = null;
  if (typeof indexedDB !== 'undefined') {
    try { state = (await idb<SaveState | undefined>('saves', 'readonly', (s) => s.get(profileId))) ?? null; }
    catch { /* repli */ }
  }
  if (!state) {
    const raw = localStorage.getItem(`${LS_PREFIX}save:${profileId}`);
    try { state = raw ? JSON.parse(raw) as SaveState : null; } catch { state = null; }
  }
  if (state) state.settings = normalizeSettings(state.settings);
  return state;
}

export async function deleteProfile(profileId: string): Promise<void> {
  if (typeof indexedDB !== 'undefined') {
    try {
      await idb('profiles', 'readwrite', (s) => s.delete(profileId));
      await idb('saves', 'readwrite', (s) => s.delete(profileId));
    } catch { /* repli */ }
  }
  localStorage.setItem(`${LS_PREFIX}profiles`, JSON.stringify(lsProfiles().filter((p) => p.id !== profileId)));
  localStorage.removeItem(`${LS_PREFIX}save:${profileId}`);
}

export function exportSaveJson(state: SaveState): string {
  return JSON.stringify({ format: 'engagement-eleves-save', version: state.version, exportedAt: new Date().toISOString(), state }, null, 2);
}

export function importSaveJson(text: string): SaveState {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('Le fichier n’est pas un JSON valide.'); }
  const candidate = (parsed as { state?: SaveState }).state ?? (parsed as SaveState);
  if (!candidate || candidate.version !== 1 || !candidate.profileId || !Array.isArray(candidate.situationRecords) || !candidate.settings) {
    throw new Error('Ce fichier n’est pas une sauvegarde ENGAGEMENT DES ÉLÈVES compatible.');
  }
  candidate.settings = normalizeSettings(candidate.settings);
  return candidate;
}

function esc(value: string): string {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

export function printableDocument(title: string, body: string): string {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:'Segoe UI',Arial,sans-serif;max-width:920px;margin:2rem auto;line-height:1.5;color:#18202c}
h1{border-bottom:3px double #7d3546;padding-bottom:.4rem}h2,h3{color:#7d3546;margin-top:1.6rem}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #99a3ad;padding:.45rem;text-align:left;vertical-align:top}
th{background:#eef1f4}.petit{font-size:.82rem;color:#556}li{margin-bottom:.3rem}@media print{body{margin:0}}</style>
</head><body>${body}</body></html>`;
}

export function exportBilanHtml(state: SaveState, data: GameData): string {
  const situations = data.situations.filter((s) => state.completedSituations.includes(s.id));
  const rows = situations.map((s) => {
    const record = state.situationRecords.find((r) => r.id === s.id);
    return `<tr><td>${s.numero}</td><td>${esc(s.titre)}</td><td>${esc(s.objectifProfessionnel)}</td><td>${record?.decisions.map((d) => esc(d.label)).join(' ; ') ?? '—'}</td></tr>`;
  }).join('');
  const obstacles = situations.map((s) => `<li>${esc(s.titre)} : ${esc(s.hypotheses.map((h) => h.texte).join(' / '))}</li>`).join('');
  const strategies = situations.map((s) => {
    const record = state.situationRecords.find((r) => r.id === s.id);
    return `<li>${esc(s.titre)} — ${record ? record.decisions.map((d) => esc(`${d.label} (${d.qualite})`)).join(', ') : 'non exploré'}</li>`;
  }).join('');
  const modules = data.modules.filter((m) => state.modulesDone.includes(m.id));
  const refs = new Set<string>();
  situations.forEach((s) => s.debrief.references.forEach((r) => refs.add(r)));
  modules.forEach((m) => m.referenceIds.forEach((r) => refs.add(r)));
  const refLines = [...refs].map((id) => {
    const r = data.references.find((x) => x.id === id);
    return r ? `<li>${esc(r.authors)} (${esc(String(r.year))}), ${esc(r.title)} — ${r.url ? `<a href="${esc(r.url)}">${esc(r.url)}</a>` : esc(r.doi)}</li>` : '';
  }).join('');
  const plan = state.actionPlan.map((g, i) => `<tr><td>${i + 1}</td><td>${esc(g.titre)}</td><td>${esc(g.situation)}</td><td>${esc(g.objectif)}</td><td>${esc(g.amenagements)}</td><td>${esc(g.indicateurs)}</td><td>${esc(g.reevaluation)}</td></tr>`).join('');
  const reflexions = Object.entries(state.reflexions).map(([k, v]) => `<li><strong>${esc(k)}</strong> : ${esc(v)}</li>`).join('');
  return printableDocument('Bilan de formation — Engagement des élèves', `
    <h1>Bilan de formation — ENGAGEMENT DES ÉLÈVES</h1>
    <p><strong>Profil :</strong> ${esc(state.profileName)} · <strong>Période :</strong> ${esc(state.createdAt.slice(0,10))} au ${esc(state.updatedAt.slice(0,10))}</p>
    <p class="petit">Les indicateurs du jeu sont des hypothèses de simulation. Ils ne constituent ni une mesure neuropsychologique, ni une évaluation certificative.</p>
    <h2>Situations explorées (${situations.length}/18)</h2>
    <table><thead><tr><th>#</th><th>Situation</th><th>Objectif professionnel</th><th>Décisions argumentées</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Aucune situation terminée.</td></tr>'}</tbody></table>
    <h2>Obstacles identifiés</h2><ul>${obstacles || '<li>Aucun obstacle identifié pour le moment.</li>'}</ul>
    <h2>Stratégies expérimentées</h2><ul>${strategies || '<li>Aucune stratégie expérimentée.</li>'}</ul>
    <h2>Connaissances scientifiques mobilisées</h2><ul>${modules.map((m) => `<li>${esc(m.titre)}</li>`).join('') || '<li>Aucun module explore.</li>'}</ul>
    <h2>Références mobilisées</h2><ul>${refLines || '<li>Aucune référence mobilisée.</li>'}</ul>
    <h2>Décisions et points à approfondir</h2><ul>${reflexions || '<li>Aucune réflexion enregistrée.</li>'}</ul>
    <h2>Plan d’action — trois gestes professionnels</h2>
    <table><thead><tr><th>#</th><th>Geste</th><th>Situation</th><th>Objectif</th><th>Aménagements</th><th>Indicateurs observables</th><th>Réévaluation</th></tr></thead><tbody>${plan || '<tr><td colspan="7">Plan d’action à compléter.</td></tr>'}</tbody></table>
    <p class="petit">Document généré localement par le jeu, sans transmission de données.</p>`);
}

export function exportToolHtml(title: string, lines: string[]): string {
  return printableDocument(title, `<h1>${esc(title)}</h1><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
  <p class="petit">Cas de formation. Outil imprimable, à adapter au contexte réel et au PPS de chaque élève.</p>`);
}

export function downloadText(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
