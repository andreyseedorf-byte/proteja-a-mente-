import { access, cp, copyFile, mkdir, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(projectRoot, 'dist');
const temporaryDir = path.join(projectRoot, '.dist-build');
const backupDir = path.join(projectRoot, '.dist-backup');
const htmlFiles = (await readdir(projectRoot, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => entry.name)
  .sort();

if (htmlFiles.length === 0) {
  throw new Error('Nenhuma página HTML foi encontrada na raiz do projeto.');
}

const requiredFiles = [
  ...htmlFiles,
  'style.css',
  'script.js',
  'login.css',
  'img',
  'src/auth/login.js',
  'src/auth/session.js',
];
for (const file of requiredFiles) {
  try {
    await access(path.join(projectRoot, file));
  } catch {
    throw new Error(`Arquivo necessário para o build não encontrado: ${file}`);
  }
}

await rm(temporaryDir, { recursive: true, force: true });
await rm(backupDir, { recursive: true, force: true });
await mkdir(temporaryDir, { recursive: true });
let previousOutputMoved = false;

try {
  for (const file of [...htmlFiles, 'style.css', 'script.js', 'login.css']) {
    await copyFile(path.join(projectRoot, file), path.join(temporaryDir, file));
  }

  await cp(path.join(projectRoot, 'img'), path.join(temporaryDir, 'img'), { recursive: true });
  await build({
    entryPoints: [
      path.join(projectRoot, 'src/auth/login.js'),
      path.join(projectRoot, 'src/auth/session.js'),
    ],
    bundle: true,
    format: 'esm',
    target: 'es2022',
    outdir: temporaryDir,
    entryNames: '[name]',
    logLevel: 'info',
  });

  for (const bundle of ['login.js', 'session.js']) {
    await access(path.join(temporaryDir, bundle));
  }

  try {
    await rename(outputDir, backupDir);
    previousOutputMoved = true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  try {
    await rename(temporaryDir, outputDir);
  } catch (error) {
    if (previousOutputMoved) {
      await rename(backupDir, outputDir);
      previousOutputMoved = false;
    }
    throw error;
  }

  if (previousOutputMoved) {
    await rm(backupDir, { recursive: true, force: true });
    previousOutputMoved = false;
  }

  console.log(`Pacote Cloudflare criado em dist/: ${htmlFiles.length} páginas, CSS, JavaScript, imagens e bundles Firebase.`);
} catch (error) {
  await rm(temporaryDir, { recursive: true, force: true });
  if (previousOutputMoved) {
    await rename(backupDir, outputDir);
  }
  throw error;
}
