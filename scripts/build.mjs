import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const marker = '/*__GAME__*/';
const templatePath = resolve(root, 'src/index.html');
const outPath = resolve(root, 'dist/index.html');

const result = await build({
  entryPoints: [resolve(root, 'src/browser/main.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  target: ['chrome110'],
  minify: true,
  legalComments: 'none',
  charset: 'utf8'
});

const js = result.outputFiles?.[0]?.text;
if (typeof js !== 'string' || js.length < 1000) {
  throw new Error('esbuild produced no bundle');
}

const template = readFileSync(templatePath, 'utf8');
if (!template.includes(marker)) {
  throw new Error(`missing ${marker} marker in src/index.html`);
}

const html = template.replace(marker, js);
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, html);
console.log(`built dist/index.html (${html.length} bytes, bundle ${js.length} bytes)`);
