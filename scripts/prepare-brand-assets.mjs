import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';

const root = process.cwd();

function decode(source, destination, compressed = false) {
  const input = join(root, source);
  if (!existsSync(input)) throw new Error(`Missing HANJI brand source: ${source}`);
  const encoded = readFileSync(input, 'utf8').trim();
  const bytes = Buffer.from(encoded, 'base64');
  const output = compressed ? gunzipSync(bytes) : bytes;
  const target = join(root, destination);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, output);
}

for (const name of [
  'imagotipo.svg',
  'favicon.svg',
  'isotipo.svg',
  'monocromo_grafito.svg',
  'monocromo_negativo_paper.svg',
  'logotipo_grafito.svg',
  'logotipo_negativo_paper.svg',
  'isotipo_nombre.svg',
  'imagotipo_negativo_paper.svg',
  'isotipo_nombre_negativo_paper.svg',
]) {
  decode(`brand-source/svg/${name}.gz.b64`, `public/brand/${name}`, true);
}

for (const name of ['32x32.png', '128x128.png', '128x128@2x.png', 'icon.png', 'icon.ico']) {
  decode(`brand-source/tauri/${name}.b64`, `src-tauri/icons/${name}`);
}

console.log('HANJI brand assets prepared.');
