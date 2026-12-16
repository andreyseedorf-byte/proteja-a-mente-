import { cp, copyFile, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(projectRoot, 'dist');
const htmlFiles = (await readdir(projectRoot, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => entry.name)
  .sort();

if (htmlFiles.length === 0) {
  throw new Error('Nenhuma página HTML foi encontrada na raiz do projeto.');
}

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });

for (const file of [...htmlFiles, 'style.css', 'script.js']) {
  await copyFile(path.join(projectRoot, file), path.join(outputDir, file));
}

await cp(path.join(projectRoot, 'img'), path.join(outputDir, 'img'), { recursive: true });
console.log(`Pacote Cloudflare criado em dist/: ${htmlFiles.length} páginas, CSS, JavaScript e imagens.`);
