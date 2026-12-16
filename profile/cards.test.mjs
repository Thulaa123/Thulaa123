import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { percentages, streaks } from './metrics.mjs';

test('a partial last day keeps yesterday’s streak, but two empty days end it', () => {
  const days = [2, 1, 3, 0, 5, 0].map((count, date) => ({ count, date }));
  const { total, best, current } = streaks(days);
  assert.equal(total, 11);
  assert.deepEqual(best, days.slice(0, 3));
  assert.deepEqual(current, [days[4]]);
  assert.equal(streaks([...days, { count: 0 }]).current.length, 0);
  assert.equal(streaks([{ count: 0 }]).best.length, 0);
});

test('ties use the most recent streak', () => {
  const days = [1, 2, 0, 3, 4].map((count, date) => ({ count, date }));
  const { best, current } = streaks(days);
  assert.deepEqual(best, days.slice(-2));
  assert.deepEqual(current, best);
});

test('language chart allocates exactly 100 squares, including the long tail', () => {
  const parts = percentages({ JS: 88, Go: 60, Python: 50, PHP: 49, CSS: 40, HTML: 38, Dart: 6 });
  assert.equal(parts.length, 6);
  assert.equal(parts.at(-1).name, 'Other');
  assert.equal(parts.reduce((sum, { value }) => sum + value, 0), 100);
  assert.deepEqual(percentages({}), []);
  assert.deepEqual(percentages({ A: 1, B: 1, C: 1 }).map(s => s.value), [34, 33, 33]);
});

test('the generated README pairs each image with its dark equivalent and descriptive text', async () => {
  const read = path => readFile(new URL(path, import.meta.url), 'utf8');
  const markdown = await read('../README.md');
  const images = [...markdown.matchAll(/<source media="\(prefers-color-scheme: dark\)" srcset="https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/profile\/cards\/(.+?)-dark\.svg\?v=[a-f0-9]{12}">\s*<img width="\d+%" src="https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/main\/profile\/cards\/\1-light\.svg\?v=[a-f0-9]{12}" alt="([^"]+)">/g)];
  assert.equal(images.length, 17);
  assert.equal(new Set(images.map(m => m[1])).size, 17);
  const config = JSON.parse(await read('config.json'));
  const root = `https://raw.githubusercontent.com/${config.username}/${config.username}/main/profile/cards/`;
  const urls = config.projects.map(p => p.url).concat(config.links.map(l => l[2]));
  for (const url of urls) assert.ok(markdown.includes('<a href="' + url + '"><picture>'));
  if (process.env.GITHUB_ACTIONS) assert.doesNotMatch(markdown, /Sample data/);
  for (const [, key] of images) {
    for (const theme of ['dark', 'light']) {
      const svg = await read('cards/' + key + '-' + theme + '.svg');
      const version = createHash('sha256').update(svg).digest('hex').slice(0, 12);
      assert.ok(markdown.includes(root + key + '-' + theme + '.svg?v=' + version));
      assert.match(svg, /data:font\/woff2;base64,/);
      assert.match(svg, /prefers-reduced-motion:reduce/);
      assert.match(svg, /@keyframes/);
      assert.doesNotMatch(svg.replace(/base64,[^)]+/g, ''), /<script|<foreignObject|href=|url\(https?:|NaN|undefined/);
    }
  }
});

test('Holopin links the live badge board to the configured collection', async () => {
  const { holopin } = JSON.parse(await readFile(new URL('config.json', import.meta.url)));
  const markdown = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const board = `<a href="https://holopin.io/@${holopin}"><img width="100%" src="https://holopin.me/${holopin}"`;
  assert.ok(holopin && markdown.includes(board));
  assert.ok(markdown.indexOf(board) > markdown.indexOf('project-4-light.svg'));
  assert.ok(markdown.indexOf(board) < markdown.indexOf('link-1-light.svg'));
});
