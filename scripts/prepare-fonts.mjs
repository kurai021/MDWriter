import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archivePath = path.join(root, 'src-tauri/resources/fonts/CommitMono-1.143.zip');
const outputDir = path.join(root, 'public/fonts');
const zip = await readFile(archivePath);

function extractFontEntries(buffer) {
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65558); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new Error('Commit Mono archive has no ZIP directory.');
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('Invalid Commit Mono ZIP entry.');
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    offset += 46 + nameLength + extraLength + commentLength;
    if (!/\.(?:woff2?|ttf|otf)$/i.test(name)) continue;
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) continue;
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
    const data = method === 0 ? compressed : method === 8 ? inflateRawSync(compressed) : null;
    if (data) entries.push({ name, data });
  }
  return entries;
}

const candidates = extractFontEntries(zip);
const regular = candidates.find((entry) => /(400|regular)/i.test(path.basename(entry.name))) ?? candidates[0];
const medium = candidates.find((entry) => /(500|medium)/i.test(path.basename(entry.name))) ?? regular;
if (!regular) throw new Error('Commit Mono archive did not contain a usable font file.');
await mkdir(outputDir, { recursive: true });
const format = (name) => {
  const ext = path.extname(name).toLowerCase();
  return ext === '.woff2' ? 'woff2' : ext === '.woff' ? 'woff' : 'truetype';
};
const ext = (name) => path.extname(name).toLowerCase();
const regularName = 'CommitMono-Regular' + ext(regular.name);
const mediumName = 'CommitMono-Medium' + ext(medium.name);
await writeFile(path.join(outputDir, regularName), regular.data);
await writeFile(path.join(outputDir, mediumName), medium.data);
const css = `@font-face { font-family: 'Commit Mono'; src: url('./${regularName}') format('${format(regular.name)}'); font-style: normal; font-weight: 400; font-display: swap; }\n@font-face { font-family: 'Commit Mono'; src: url('./${mediumName}') format('${format(medium.name)}'); font-style: normal; font-weight: 500 700; font-display: swap; }\n`;
await writeFile(path.join(outputDir, 'commit-mono.css'), css);
