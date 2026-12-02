// Correction ponctuelle : garantir l'import de showScreen dans les scènes qui l'utilisent.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, 'src/scenes');
let count = 0;
for (const file of readdirSync(dir)) {
  const path = resolve(dir, file);
  const source = readFileSync(path, 'utf8');
  if (!source.includes('showScreen(')) continue;
  const fixed = source.replace(/import \{([^}]*)\} from '\.\.\/ui\/dom';/, (match, names) => (
    names.includes('showScreen') ? match : `import {${names.trim()}, showScreen} from '../ui/dom';`
  ));
  if (fixed !== source) { writeFileSync(path, fixed); count += 1; }
}
console.log(`[fix] ${count} import(s) corrigé(s).`);
