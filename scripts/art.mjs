import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

export async function illustration(project) {
  const source = await readFile(project.illustration);
  const svg = source.toString('utf8');
  assert(svg.includes('viewBox="0 0 128 128"'), 'Use the square illustration grid');
  assert(!/<(?:script|foreignObject|image|text|a)\b|\bon\w+\s*=|href\s*=|@import|url\s*\(/i.test(svg),
    'Use self-contained SVG artwork');
  assert(source.length < 80000, 'Illustration exceeds the size limit');
  const hash = createHash('sha256').update(source).digest('hex').slice(0, 12);
  const path = `assets/images/${project.slug}-${hash}.svg`;
  return {source, asset: {path, width: 112, height: 112, bytes: source.length}};
}
