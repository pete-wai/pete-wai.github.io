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

const raw = (r, path) => `https://raw.githubusercontent.com/${r.repo}/${r.commit}/${path}`;
const commit = (r, sha) => `https://github.com/${r.repo}/commit/${sha}`;
const dateLabel = date => new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const dates = Array.from({ length: 7 }, (_, i) => [`${2026-i}-10-01`, `${2026-i}-04-01`]).flat();
assert.deepEqual(records.map(r => r.date), dates);

async function source(r, path, blob, name) {
  const file = offline + '/json/' + name;
  let bytes;
  try {
    bytes = await readFile(file);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    const response = await fetch(raw(r, path));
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

// The newer status log has a different population from the legacy listing.
function classBreakdown(events, cutoff) {
  const latest = new Map();
  events.sort((a, b) => Date.parse(a.transition_date) - Date.parse(b.transition_date)
    || Date.parse(a.recorded_date) - Date.parse(b.recorded_date));
  for (const event of events) {
    assert(event.product_id && Number.isFinite(Date.parse(event.transition_date)));
    if (Date.parse(event.transition_date) >= Date.parse(cutoff)) continue;
    const prev = latest.get(event.product_id);
    if (prev && prev.transition_date === event.transition_date && prev.recorded_date === event.recorded_date) {
      assert.equal(prev.to_status, event.from_status, 'Ambiguous simultaneous transitions');
    }
    latest.set(event.product_id, event);
  }
  return ['Authorized', 'FedRAMP Certified'].map(label => {
    const counts = { 'Class A': 0, 'Class B': 0, 'Class C': 0, 'Class D': 0, 'unclassified': 0 };
    for (const e of latest.values()) {
      if (e.to_status === label) counts[Object.hasOwn(counts, e.cert_class) ? e.cert_class : 'unclassified']++;
    }
    return `<p><b>${sum(counts)} ${label}</b> · ${list(counts)}</p>`;
  }).join('\n    ');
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

const csv = [['date', 'services', ...statuses, ...impacts.map(k => 'Authorized ' + k),
  'committed_at_utc', 'commit', 'json_commit', 'json', 'git_blob']];
const rows = [];
const localLinks = new Map();
for (const r of records) {
  assert(Date.parse(r.committedAt) < Date.parse(r.date));
  const filename = r.date + '.json';
  const data = await source(r, r.path, r.blob, filename);
  const { total, status, impact } = summarize(data);
  const url = raw(r, r.path);
  localLinks.set(url, 'json/' + filename);
  csv.push([r.date, total, ...Object.values(status), ...Object.values(impact),
    r.committedAt, commit(r, r.commit), commit(r, r.fileCommit), url, r.blob]);

  let extra = '';
  if (r.extra) {
    const log = 'fedramp-status-changelog.json';
    const packages = 'fedramp-frc-cso-pkg.json';
    const files = {};
    for (const [path, blob] of Object.entries(r.extra)) {
      files[path] = await source(r, path, blob, path);
      localLinks.set(raw(r, path), 'json/' + path);
    }
    const classes = classBreakdown(files[log].certprocessstatuschangelog, r.date);
    extra = `
  <details>
    <summary>Certification classes in the separate status log</summary>
    <p>The log covers a different set of services. These counts use each product ID’s last transition before October 1. They overlap with the listings above and should be read separately.</p>
    ${classes}
    <p>Three certified records have no usable class. Two say “Unknown” and one says “Government Community Cloud.”</p>
    <p><a href="${raw(r, log)}">Status log JSON</a> · <a href="${raw(r, packages)}">Package JSON</a></p>
  </details>`;
  }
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
    <dt>Status</dt><dd>${list(status, true)}</dd>
    <dt>Authorized by impact</dt><dd>${list(impact)}</dd>
  </dl>${extra}
</article>`);
}

const newest = records[0];
const html = template.replace('{{rows}}', rows.join('\n'))
  .replace('{{readme}}', `https://github.com/${newest.repo}/blob/${newest.commit}/README.md`);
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
