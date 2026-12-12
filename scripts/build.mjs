import {readFile, writeFile} from 'node:fs/promises';
import {validate, sorted, escape as e, disclaimer} from './catalog.mjs';

const projects = JSON.parse(await readFile('data/catalog.json'));
validate(projects);
const images = JSON.parse(await readFile('data/images.json'));
const date = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York'
});

const entries = sorted(projects).map((p, i) => {
  const {path, width, height} = images[p.slug];
  const loading = i === 0 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<li data-project="${e(p.slug)}">
  <article class="project">
    <img src="/${e(path)}" width="${width}" height="${height}" alt="" ${loading} decoding="async">
    <h2><a href="${e(p.url)}">${e(p.title)}</a></h2>
    <p>${e(p.description)}</p>
    <time datetime="${e(p.publishedAt)}">${date.format(new Date(p.publishedAt))}</time>
    <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15"/></svg>
  </article>
</li>`;
}).join('\n');

let html = await readFile('templates/page.html', 'utf8');
const fields = {CSS: await readFile('templates/style.css', 'utf8'), DISCLAIMER: e(disclaimer), ENTRIES: entries};
html = html.replace(/{{(CSS|DISCLAIMER|ENTRIES)}}/g, (_, key) => fields[key]);
if (process.argv.includes('--check')) {
  if (html !== await readFile('index.html', 'utf8')) throw Error('Generated HTML is stale');
  console.log('Generated HTML is current');
} else {
  await writeFile('index.html', html);
  console.log(`Built ${projects.length} projects`);
}
