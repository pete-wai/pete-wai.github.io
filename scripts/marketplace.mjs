// Run with mise exec -- node scripts/marketplace.mjs [--check].
// Only the offline copy under output/ contains the original JSON files.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const records = JSON.parse(await readFile('data/marketplace.json'));
const template = await readFile('templates/marketplace.html', 'utf8');
const site = 'fedramp-snapshots';
const offline = 'output/' + site;
await mkdir(offline + '/json', { recursive: true });
await mkdir(site, { recursive: true });

const raw = r => `https://raw.githubusercontent.com/${r.repo}/${r.commit}/${r.path}`;
const commit = (r, sha) => `https://github.com/${r.repo}/commit/${sha}`;
const dateLabel = date => new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const dates = Array.from({ length: 7 }, (_, i) => [`${2026-i}-10-01`, `${2026-i}-04-01`]).flat();
assert.deepEqual(records.map(r => r.date), dates);

async function source(r, name) {
  assert(['data/data.json', 'data.json'].includes(r.path));
  const { path, blob } = r;
  const file = offline + '/json/' + name;
  let bytes;
  try {
    bytes = await readFile(file);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    const response = await fetch(raw(r));
    assert(response.ok, `${path} returned ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  const hash = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  assert.equal(hash, blob, `Unexpected Git blob for ${name}`);
  const json = JSON.parse(bytes);
  if (!process.argv.includes('--check')) await writeFile(file, bytes);
  return json.data;
}

const statuses = ['Authorized', 'Ready', 'In Process', 'Agency In Process'];
const impacts = ['LI-SaaS', 'Low', 'Moderate', 'High', '20x Low', '20x Moderate'];
const sum = counts => Object.values(counts).reduce((a, b) => a + b, 0);
function summarize(data) {
  const products = data.Providers ?? data.Products;
  const ids = new Set();
  const status = Object.fromEntries(statuses.map(k => [k, 0]));
  const impact = Object.fromEntries(impacts.map(k => [k, 0]));
  for (const p of products) {
    const id = p.Package_ID ?? p.id;
    assert(id && !ids.has(id), 'Missing or duplicate package ID');
    ids.add(id);
    const label = p.Designation === 'Compliant' ? 'Authorized' : (p.Designation ?? p.status).replace(/^FedRAMP /, '');
    assert(statuses.includes(label), label);
    status[label]++;
    if (label === 'Authorized') {
      const level = (p.Impact_Level ?? p.impact_level).replace(/^Li-SaaS( \(Moderate In Process\))?$/, 'LI-SaaS');
      assert(impacts.includes(level), level);
      impact[level]++;
    }
  }
  assert.equal(sum(status), ids.size);
  assert.equal(sum(impact), status.Authorized);
  if (data.Metrics) assert.equal(status.Authorized, data.Metrics.total);
  return { total: ids.size, status, impact };
}

// Only the October 2026 report groups impact labels into classes.
// Each impact contributes to exactly one class and one CSV column.
const classes = {
  'Class B (Low)': ['LI-SaaS', 'Low', '20x Low'],
  'Class C (Moderate)': ['Moderate', '20x Moderate'],
  'Class D (High)': ['High']
};
assert.deepEqual(Object.values(classes).flat().sort(), [...impacts].sort());
function byClass(impact) {
  const result = {};
  for (const [label, levels] of Object.entries(classes)) {
    result[label] = levels.reduce((count, level) => count + impact[level], 0);
  }
  assert.equal(sum(result), sum(impact));
  return result;
}

function list(counts, lowercase = false) {
  return Object.entries(counts).filter(([, n]) => n).map(([label, n]) => {
    let text = lowercase ? label.toLowerCase() : label;
    if (label.startsWith('20x ')) text = 'at ' + label;
    if (label === 'In Process' && counts['Agency In Process']) text = 'in process with FedRAMP';
    if (label === 'Agency In Process') text = 'in process with agencies';
    return `<span><b>${n}</b> ${text}</span>`;
  }).join(', ');
}

const csv = [['date', 'services', 'Authorized or certified', ...statuses.slice(1),
  ...impacts.map(k => 'Authorized ' + k), ...Object.keys(classes),
  'committed_at_utc', 'commit', 'json_commit', 'json', 'git_blob']];
const rows = [];
const localLinks = new Map();
for (const r of records) {
  assert(Date.parse(r.committedAt) < Date.parse(r.date));
  const filename = r.date + '.json';
  const data = await source(r, filename);
  const { total, status, impact } = summarize(data);
  const url = raw(r);
  localLinks.set(url, 'json/' + filename);
  const october = r.date === '2026-10-01';
  const breakdown = october ? byClass(impact) : impact;
  const { Authorized, ...otherStatuses } = status;
  const displayStatus = october ? { 'Certified (authorized)': Authorized, ...otherStatuses } : status;
  csv.push([r.date, total, ...Object.values(status),
    ...[...impacts, ...Object.keys(classes)].map(label => breakdown[label] ?? ''),
    r.committedAt, commit(r, r.commit), commit(r, r.fileCommit), url, r.blob]);

  const extra = october ? `
  <details>
    <summary>How the impact levels map to classes</summary>
    <p>The Marketplace file lists ${Authorized} services as “FedRAMP Authorized.” Each counts once as certified. This summary groups the file’s impact levels into classes.</p>
    <p><b>Class B</b> includes ${impact['LI-SaaS']} LI-SaaS, ${impact.Low} Low and ${impact['20x Low']} at 20x Low.</p>
    <p><b>Class C</b> includes ${impact.Moderate} Moderate and ${impact['20x Moderate']} at 20x Moderate.</p>
    <p><b>Class D</b> includes ${impact.High} High.</p>
  </details>` : '';
  const date = dateLabel(r.date);
  const change = r.fileCommit === r.commit ? '' : `
      <a href="${commit(r, r.fileCommit)}" aria-label="File change for ${date} on GitHub">File change&nbsp;<span aria-hidden="true">↗</span></a>`;
  rows.push(`<article>
  <div class="heading">
    <h2><time datetime="${r.date}">${date}</time></h2>
    <span class="total">${total} services</span>
    <div class="links">
      <a href="${url}" aria-label="JSON for ${date}">JSON</a>
      <a href="${commit(r, r.commit)}" aria-label="Commit for ${date} on GitHub">Commit&nbsp;<span aria-hidden="true">↗</span></a>${change}
    </div>
  </div>
  <dl>
    <dt>Status</dt><dd>${list(displayStatus, true)}</dd>
    <dt>${october ? 'Certified by class' : 'Authorized by impact'}</dt><dd>${list(breakdown)}</dd>
  </dl>${extra}
</article>`);
}

const html = template.replace('{{rows}}', rows.join('\n'));
let local = html;
for (const [url, file] of localLinks) local = local.replace(url, file);
const summary = csv.map(row => row.join(',')).join('\n') + '\n';
for (const [dir, page] of [[site, html], [offline, local]]) {
  for (const [name, body] of [['index.html', page], ['summary.csv', summary]]) {
    const file = dir + '/' + name;
    if (process.argv.includes('--check')) {
      if (dir === site) assert.equal(await readFile(file, 'utf8'), body, file + ' is stale');
    } else await writeFile(file, body);
  }
}
console.log(`Verified ${records.length} snapshots and ${localLinks.size} JSON files.`);
