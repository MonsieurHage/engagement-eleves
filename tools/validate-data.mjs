// Validation automatique de la cohérence des données pédagogiques.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
const errors = [];
const check = (cond, msg) => { if (!cond) errors.push(msg); };

const files = {
  students: 'data/students/students.json',
  dialogues: 'data/dialogues/dialogues.json',
  situations: 'data/situations/situations.json',
  modules: 'data/modules/modules.json',
  neuromyths: 'data/neuromyths/neuromyths.json',
  rewards: 'data/rewards/rewards.json',
  tools: 'data/tools/tools.json',
  references: 'data/references/references.json',
  progress: 'data/progress/progress.json',
  rooms: 'data/rooms/rooms.json',
  strategies: 'data/strategies/strategies.json',
  index: 'data/index.json',
};
for (const [name, path] of Object.entries(files)) check(existsSync(resolve(root, path)), `Fichier absent : ${path}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const data = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, read(v)]));
const students = data.students;
const situations = data.situations.situations ?? [];
const modules = data.modules.modules ?? [];
const tools = data.tools.outils ?? [];
const refs = data.references.references ?? [];
const refIds = new Set(refs.map((r) => r.id));
const studentIds = new Set(students.map((s) => s.id));
const moduleIds = new Set(modules.map((m) => m.id));
const indicators = new Set(data.progress.indicateurs.map((i) => i.id));
const banned = /dopamine.*(taux|niveau)|niveau cérébral|potentiel neurologique/i;

check(students.length === 20, `20 élèves attendus, ${students.length} trouvés`);
check(situations.length === 18, `18 situations attendues, ${situations.length} trouvées`);
check(modules.length === 8, `8 modules attendus, ${modules.length} trouvés`);
check(tools.length === 15, `15 outils attendus, ${tools.length} trouvés`);
check(data.dialogues.length === 20, `20 dialogues attendus, ${data.dialogues.length} trouvés`);
check(data.neuromyths.length === 9, `9 neuromythes attendus, ${data.neuromyths.length} trouvés`);

const allRefs = [];
const collectRefs = (obj, where) => {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj.referenceIds)) allRefs.push(...obj.referenceIds.map((id) => [id, where]));
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'referenceIds') continue;
    if (Array.isArray(v)) v.forEach((item, i) => collectRefs(item, `${where}.${k}[${i}]`));
    else if (v && typeof v === 'object') collectRefs(v, `${where}.${k}`);
  }
};
collectRefs(data.situations, 'situations');
collectRefs(data.modules, 'modules');
collectRefs(data.neuromyths, 'neuromyths');
collectRefs(data.rewards, 'rewards');
collectRefs(data.tools, 'tools');
for (const [id, where] of allRefs) check(refIds.has(id), `Référence inconnue ${id} (${where})`);

for (const s of situations) {
  check(studentIds.has(s.studentId), `Situation ${s.id}: élève inconnu ${s.studentId}`);
  check(s.options?.length >= 3, `Situation ${s.id}: moins de 3 options`);
  check(s.options.filter((o) => o.qualite === 'pertinente').length >= 2, `Situation ${s.id}: moins de 2 options pertinentes`);
  check(s.questionsReflexives?.length === 3, `Situation ${s.id}: 3 questions réflexives attendues`);
  check(s.faitsObservables?.length >= 3, `Situation ${s.id}: faits observables insuffisants`);
  check(s.informationsComplementaires?.length >= 1, `Situation ${s.id}: informations complémentaires absentes`);
  check(s.ajustement?.options?.length >= 2, `Situation ${s.id}: ajustements insuffisants`);
  for (const o of s.options ?? []) {
    for (const key of Object.keys(o.effets ?? {})) check(indicators.has(key), `Situation ${s.id}, option ${o.id}: indicateur inconnu ${key}`);
    for (const [key, v] of Object.entries(o.effets ?? {})) check(typeof v === 'number' && v >= -2 && v <= 2, `Situation ${s.id}, option ${o.id}: effet invalide ${key}=${v}`);
  }
}
for (const s of students) check(!banned.test(JSON.stringify(s)), `Élève ${s.id}: formulation interdite`);
for (const s of situations) check(!banned.test(JSON.stringify(s)), `Situation ${s.id}: formulation interdite`);
for (const m of modules) check(!banned.test(JSON.stringify(m)), `Module ${m.id}: formulation interdite`);
for (const d of data.dialogues) check(studentIds.has(d.studentId), `Dialogue: élève inconnu ${d.studentId}`);
for (const s of situations) for (const m of s.modulesIds ?? []) check(moduleIds.has(m), `Situation ${s.id}: module inconnu ${m}`);
check(data.index.order.length === 18, 'index.order doit contenir 18 situations');

if (errors.length) {
  console.error(`VALIDATION ÉCHOUÉE (${errors.length}) :\n${errors.slice(0, 60).join('\n')}`);
  process.exit(1);
}
console.log(`[check:data] OK — ${students.length} élèves, ${situations.length} situations, ${modules.length} modules, ${tools.length} outils, ${refs.length} références.`);
