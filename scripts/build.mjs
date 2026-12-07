// Arma dist/index.html (un solo archivo, se abre con doble clic) a partir de src/.
// La plantilla src/index.html marca con @@INCLUDE ruta@@ dónde va cada archivo de css/ y js/.
// Uso: node scripts/build.mjs        (o: npm run build)
//      node scripts/build.mjs --check (falla si dist/index.html no coincide con src/)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const out = join(root, 'dist', 'index.html');

const template = readFileSync(join(src, 'index.html'), 'utf8');
const used = [];
const html = template.replace(/^@@INCLUDE (.+?)@@$/gm, (_, file) => {
  const path = join(src, file);
  if (!existsSync(path)) throw new Error(`Falta el archivo ${file}`);
  used.push(file);
  return readFileSync(path, 'utf8').replace(/\n$/, '');
});

if (process.argv.includes('--check')) {
  const current = existsSync(out) ? readFileSync(out, 'utf8') : '';
  if (current !== html) {
    console.error('dist/index.html no está actualizado: corré "npm run build" y subí el resultado.');
    process.exit(1);
  }
  console.log('dist/index.html está al día.');
} else {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(`dist/index.html: ${used.length} archivos, ${(html.length / 1024).toFixed(0)} KB`);
}
