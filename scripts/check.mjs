import assert from 'node:assert/strict';
import {readFile, readdir, stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
import {validate, sorted, disclaimer} from './catalog.mjs';
import {illustration} from './art.mjs';

const json = async path => JSON.parse(await readFile(path));
const projects = await json('data/catalog.json');
validate(projects);
const images = await json('data/images.json');
const art = await json('data/art-direction.json');
const html = await readFile('index.html', 'utf8');
const slugs = projects.map(p => p.slug).sort();
assert.deepEqual(Object.keys(images).sort(), slugs);
assert.deepEqual(Object.keys(art.subjects).sort(), slugs);
assert(html.includes(disclaimer));
assert(!/<script\b|\/sources\/|\.webp|\.jpg/i.test(html));
assert.deepEqual([...html.matchAll(/data-project="([^"]+)"/g)].map(m => m[1]), sorted(projects).map(p => p.slug));
assert.deepEqual([...html.matchAll(/<h2><a href="([^"]+)"/g)].map(m => m[1]), sorted(projects).map(p => p.url));
assert.equal(html.match(/fetchpriority="high"/g)?.length, 1);
execFileSync(process.execPath, ['scripts/build.mjs', '--check'], {stdio: 'inherit'});

let budget = Buffer.byteLength(html) + (await stat('assets/favicon.svg')).size;
for (const [i, p] of sorted(projects).entries()) {
  const {asset, source} = await illustration(p);
  assert.deepEqual(images[p.slug], asset);
  assert.deepEqual(await readFile(asset.path), source);
  assert(html.includes(`src="/${asset.path}"`));
  const screen = await sharp(p.screenshot.path).metadata();
  assert.deepEqual([screen.format, screen.width, screen.height], ['jpeg', 1280, 800]);
  if (i < 4) budget += asset.bytes;
}
for (const [dir, expected] of [
  ['sources/illustrations', projects.map(p => p.illustration)],
  ['sources/screenshots', projects.map(p => p.screenshot.path)],
  ['assets/images', Object.values(images).map(x => x.path)]
]) {
  const files = (await readdir(dir)).filter(f => !f.startsWith('.'));
  assert.deepEqual(files.map(f => dir + '/' + f).sort(), expected.sort(), 'Unexpected files in ' + dir);
}
assert(budget < 100000, `Mobile transfer estimate ${budget} exceeds 100 KB`);
if (process.argv.includes('--discovery')) {
  const discovered = await json('output/discovery.json');
  assert.deepEqual(discovered.issues, []);
  assert.deepEqual(projects.map(p => p.repositoryId).sort(), discovered.projects.map(p => p.repositoryId).sort(),
    'Published-site coverage differs');
  for (const d of discovered.projects) {
    const p = projects.find(p => p.repositoryId === d.repositoryId);
    for (const field of ['url','repository','deploymentId','deployedRevision','publishedAt','evidenceUrl'])
      assert.equal(p[field], d[field], `${p.slug}: stale ${field}`);
  }
}
if (process.argv.includes('--live')) for (const p of projects) {
  const r = await fetch(p.url);
  await r.body?.cancel();
  assert(r.ok && new URL(r.url).origin === 'https://pwai.dev', `${p.url}: ${r.status}`);
}
console.log(`PASS: ${projects.length} projects, order, assets, generated HTML. Mobile estimate ${budget} bytes.`);
