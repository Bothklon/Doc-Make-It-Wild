import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(resolve(ROOT, f), 'utf8');

function pngSize(file) {
  const b = readFileSync(resolve(ROOT, file));
  assert.equal(b.toString('hex', 0, 8), '89504e470d0a1a0a', `${file} is PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('PWA: manifest is linked and installable on Android Chrome', () => {
  const html = read('index.html');
  assert.ok(html.includes('<link rel="manifest" href="./manifest.webmanifest">'));
  assert.ok(html.includes('<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">'));
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.ok(m.name && m.short_name);
  assert.ok(m.short_name.length <= 12, 'short_name fits under the icon');
  assert.equal(m.start_url, './');
  assert.equal(m.scope, './');
  assert.equal(m.display, 'standalone');
  const sizes = new Set();
  for (const icon of m.icons) {
    const file = icon.src.replace(/^\.\//, '');
    assert.ok(existsSync(resolve(ROOT, file)), file);
    if (icon.type === 'image/png') {
      const [w, h] = pngSize(file);
      assert.equal(`${w}x${h}`, icon.sizes, file);
      sizes.add(`${icon.sizes}:${icon.purpose}`);
    }
  }
  assert.ok(sizes.has('192x192:any'));
  assert.ok(sizes.has('512x512:any'));
  assert.ok(sizes.has('512x512:maskable'));
  assert.deepEqual(pngSize('icons/apple-touch-icon.png'), [180, 180]);
});

test('PWA: service worker precaches manifest and icons for offline launch', () => {
  const sw = read('sw.js');
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.ok(sw.includes("'./manifest.webmanifest'"));
  assert.ok(sw.includes("'./icons/apple-touch-icon.png'"));
  for (const icon of m.icons) assert.ok(sw.includes(`'${icon.src}'`), icon.src);
  assert.ok(sw.includes("addEventListener('fetch'"), 'fetch handler present');
});
