import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {validate} from './catalog.mjs';
import {illustration} from './art.mjs';

const projects = JSON.parse(await readFile('data/catalog.json'));
validate(projects);
const pending = await Promise.all(projects.map(illustration));
const manifest = Object.fromEntries(projects.map((p, i) => [p.slug, pending[i].asset]));
await mkdir('assets/images', {recursive: true});
for (const {source, asset} of pending) await writeFile(asset.path, source);
await writeFile('data/images.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`Prepared ${pending.length} SVG illustrations`);
