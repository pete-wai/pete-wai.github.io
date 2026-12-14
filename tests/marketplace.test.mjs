import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

test('October 2026 counts each Marketplace listing once and uses only data.json', async () => {
  const records = JSON.parse(await readFile('data/marketplace.json'));
  const october = records.find(r => r.date === '2026-10-01');
  assert.equal(october.path, 'data.json');
  assert(!october.extra);
  const html = await readFile('fedramp-snapshots/index.html', 'utf8');
  const [article] = html.split('</article>');
  assert.deepEqual([...article.matchAll(/href="([^"]+\.json)"/g)].map(m => m[1]), [
    `https://raw.githubusercontent.com/${october.repo}/${october.commit}/data.json`
  ]);
  const csv = await readFile('fedramp-snapshots/summary.csv', 'utf8');
  const [headers, ...rows] = csv.trim().split('\n').map(line => line.split(','));
  assert.equal(rows.length, 14);
  for (const row of rows) {
    assert.equal(row.length, headers.length);
    const [date, total, authorized, ready, processing, agency] = row;
    assert.equal(+total, +authorized + +ready + +processing + +agency);
    const levels = row.slice(6, 12);
    const classes = row.slice(12, 15);
    if (date === october.date) {
      assert.equal(total, '662');
      assert.equal(authorized, '533');
      assert.deepEqual(classes, ['66', '373', '94']);
      assert(levels.every(v => v === ''));
    } else {
      assert(classes.every(v => v === ''));
    }
    assert.equal([...levels, ...classes].reduce((n, v) => n + Number(v), 0), +authorized);
  }
});
