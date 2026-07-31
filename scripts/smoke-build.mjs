import assert from 'node:assert/strict';
import { access, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = path.join(root, 'dist', 'apps', 'web');

const requiredFiles = [
  'index.html',
  'manifest.webmanifest',
  'offline.html',
  'sw.js',
  path.join('icons', 'app-icon.svg'),
  path.join('icons', 'maskable-icon.svg'),
];

for (const relativePath of requiredFiles) {
  await access(path.join(dist, relativePath));
}

const [index, manifestSource, serviceWorker] = await Promise.all([
  readFile(path.join(dist, 'index.html'), 'utf8'),
  readFile(path.join(dist, 'manifest.webmanifest'), 'utf8'),
  readFile(path.join(dist, 'sw.js'), 'utf8'),
]);

const manifest = JSON.parse(manifestSource);
assert.equal(manifest.lang, 'pt-BR');
assert.match(manifest.name, /Casa de São Bento/i);
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
assert.match(index, /<html lang="pt-BR">/i);
assert.doesNotMatch(index, /inspiralardecor/i);
assert.match(serviceWorker, /pathname\.startsWith\('\/api\/'\)/);

const scriptMatch = index.match(/<script[^>]+src="([^"]+\.js)"/i);
assert.ok(scriptMatch, 'O HTML precisa referenciar o bundle JavaScript de entrada.');
const entryPath = path.join(dist, scriptMatch[1].replace(/^\//, ''));
const entryStats = await stat(entryPath);
assert.ok(
  entryStats.size < 650 * 1024,
  `Bundle de entrada acima do limite de smoke: ${entryStats.size} bytes.`,
);

const assetsDirectory = path.join(dist, 'assets');
const assets = await readdir(assetsDirectory);
assert.ok(assets.some((file) => file.endsWith('.css')), 'CSS de produção ausente.');
assert.ok(assets.filter((file) => file.endsWith('.js')).length > 3, 'Rotas não foram divididas em chunks.');

console.log(
  JSON.stringify({
    status: 'ok',
    entry_kb: Math.round(entryStats.size / 1024),
    javascript_chunks: assets.filter((file) => file.endsWith('.js')).length,
    pwa_assets: requiredFiles.length,
  }),
);
