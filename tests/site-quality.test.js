import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const htmlFiles = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => entry.name)
  .sort();
const publicPages = htmlFiles.filter((file) => file !== 'login.html');
const imageTagPattern = /<img\b[^>]*>/gi;
const attribute = (markup, name) => markup.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'))?.[1] ?? null;
const sourceSetPaths = (value) => value.split(',').map((candidate) => candidate.trim().split(/\s+/)[0]);

function extractElement(markup, tagName) {
  const match = markup.match(new RegExp(`<${tagName}\\b[\\s\\S]*?<\\/${tagName}>`, 'i'));
  return match?.[0] ?? '';
}

test('mantém 16 páginas HTML estáticas completas na raiz', async () => {
  assert.equal(htmlFiles.length, 16);
  for (const file of htmlFiles) {
    const html = await readFile(path.join(root, file), 'utf8');
    assert.match(html, /<html\s+lang="pt-BR"/i, `${file}: idioma`);
    assert.match(html, /<meta\s+name="viewport"/i, `${file}: viewport`);
    assert.equal((html.match(/<main\b/gi) ?? []).length, 1, `${file}: um landmark main`);
    assert.match(html, /<h1\b/i, `${file}: título principal`);
  }
});

test('todas as imagens têm dimensões, fallback e arquivos responsivos existentes', async () => {
  let totalImages = 0;
  for (const file of htmlFiles) {
    const html = await readFile(path.join(root, file), 'utf8');
    for (const match of html.matchAll(imageTagPattern)) {
      const image = match[0];
      totalImages += 1;
      const src = attribute(image, 'src');
      const width = Number(attribute(image, 'width'));
      const height = Number(attribute(image, 'height'));
      assert.ok(src, `${file}: img sem src`);
      assert.ok(width > 0 && height > 0, `${file}: ${src} precisa de width/height`);
      assert.equal(attribute(image, 'decoding'), 'async', `${file}: ${src} precisa de decoding async`);
      assert.ok(await exists(path.join(root, src)), `${file}: fallback ausente ${src}`);
      if (src === 'img/hero.jpg') {
        assert.equal(attribute(image, 'fetchpriority'), 'high');
        assert.notEqual(attribute(image, 'loading'), 'lazy');
      } else if (src !== 'img/logo-proteja-a-mente.png') {
        assert.equal(attribute(image, 'loading'), 'lazy', `${file}: ${src} deve ser lazy`);
      } else {
        assert.notEqual(attribute(image, 'loading'), 'lazy', `${file}: logo acima da dobra não deve ser lazy`);
      }
    }
    for (const source of html.matchAll(/<source\b[^>]*>/gi)) {
      const srcset = attribute(source[0], 'srcset');
      assert.ok(srcset, `${file}: source sem srcset`);
      for (const candidate of sourceSetPaths(srcset)) {
        assert.ok(await exists(path.join(root, candidate)), `${file}: variante ausente ${candidate}`);
      }
    }
  }
  assert.equal(totalImages, 34);

  const home = await readFile(path.join(root, 'index.html'), 'utf8');
  const hero = [...home.matchAll(imageTagPattern)].map((match) => match[0]).find((image) => attribute(image, 'src') === 'img/hero.jpg');
  assert.ok(hero, 'imagem principal precisa existir');
  assert.equal(attribute(hero, 'fetchpriority'), 'high');
  assert.notEqual(attribute(hero, 'loading'), 'lazy');

  for (const file of await readdir(path.join(root, 'img', 'optimized'))) {
    assert.ok(file.endsWith('.webp'), `${file}: formato não previsto`);
    assert.ok((await stat(path.join(root, 'img', 'optimized', file))).size < 150_000, `${file}: variante acima do limite`);
  }
});

test('mantém navegação, alvos mínimos e rolagem de tabelas acessível', async () => {
  const css = await readFile(path.join(root, 'style.css'), 'utf8');
  assert.match(css, /@media\s*\(max-width:\s*767px\)\s*\{\s*html\.js-menu\s+\.site-nav\s+ul:not\(\.is-open\)\s*\{\s*display:\s*none;/i);
  assert.match(css, /\.site-nav\s+a\s*\{[^}]*min-height:\s*2\.75rem/s);
  assert.match(css, /\.footer-links\s+a\s*\{[^}]*min-height:\s*2\.75rem/s);
  assert.match(css, /tbody\s+td\s+a\s*\{[^}]*min-height:\s*2\.75rem/s);
  assert.match(css, /:focus-visible\s*\{/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);

  const mural = await readFile(path.join(root, 'mural.html'), 'utf8');
  const regions = [...mural.matchAll(/<div\b[^>]*class="table-wrap"[^>]*>/g)].map((match) => match[0]);
  assert.equal(regions.length, 2);
  for (const region of regions) {
    assert.match(region, /tabindex="0"/);
    assert.match(region, /role="region"/);
    const labelId = attribute(region, 'aria-labelledby');
    assert.ok(labelId);
    assert.match(mural, new RegExp(`<caption\\s+id="${labelId}"`));
  }
});

test('mantém footer comum sincronizado nas páginas estáticas', async () => {
  const baseline = extractElement(await readFile(path.join(root, 'index.html'), 'utf8'), 'footer');
  assert.ok(baseline);
  for (const file of publicPages) {
    const html = await readFile(path.join(root, file), 'utf8');
    assert.equal(extractElement(html, 'footer'), baseline, `${file}: footer divergiu do padrão compartilhado`);
  }
});

test('build mantém os mesmos HTML na raiz do Pages e em dist/ e inclui os bundles do Worker', async () => {
  for (const file of htmlFiles) {
    assert.equal(
      await readFile(path.join(dist, file), 'utf8'),
      await readFile(path.join(root, file), 'utf8'),
      `${file}: a saída dist deve ser o HTML estático integral da raiz`,
    );
  }
  for (const file of ['style.css', 'script.js', 'login.css', 'login.js', 'session.js']) {
    assert.ok(await exists(path.join(dist, file)), `dist/${file} ausente`);
  }
  assert.ok(await exists(path.join(dist, 'img', 'optimized', 'logo-proteja-a-mente-860.webp')));
});

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}
