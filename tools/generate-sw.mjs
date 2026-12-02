// Service worker minimal : précache local, fonctionnement hors ligne, aucun serveur applicatif.
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = existsDir(dist) ? walk(dist).map((f) => `./${relative(dist, f).replace(/\\/g, '/')}`).filter((f) => !f.includes('sw.js')) : [];
function existsDir(p) { try { return statSync(p).isDirectory(); } catch { return false; } }

const sw = `// Généré automatiquement — ENGAGEMENT DES ÉLÈVES
const CACHE = 'engagement-eleves-v5';
const FILES = ${JSON.stringify(files, null, 2)};
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok && new URL(event.request.url).origin === self.location.origin) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => cached)));
});
`;
if (existsDir(dist)) {
  writeFileSync(join(dist, 'sw.js'), sw, 'utf8');
  console.log(`[sw] ${files.length} fichiers précachés.`);
} else {
  console.log('[sw] dist absent, étape ignorée.');
}
