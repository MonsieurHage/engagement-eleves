// Copie les données JSON et les assets générés vers public/ pour Vite et GitHub Pages.
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = resolve(root, 'public');

for (const folder of ['data', 'assets']) {
  const target = resolve(publicDir, folder);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  mkdirSync(dirname(target), { recursive: true });
  cpSync(resolve(root, folder), target, { recursive: true });
}

const manifest = `{
  "name": "ENGAGEMENT DES ÉLÈVES",
  "short_name": "Engagement",
  "description": "Serious game de formation professionnelle — MIN Neurosciences CAPPEI, IFP d'Arras.",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#0a1018",
  "theme_color": "#16202e",
  "lang": "fr",
  "icons": [
    { "src": "./assets/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "./assets/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}\n`;
mkdirSync(publicDir, { recursive: true });
const { writeFileSync } = await import('node:fs');
writeFileSync(resolve(publicDir, 'manifest.webmanifest'), manifest, 'utf8');
console.log('[copy] public/data et public/assets prêts.');
