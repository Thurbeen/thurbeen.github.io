import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import site from '../src/_data/site.json' with { type: 'json' };
import { drawEmblems, drawMarks } from '../lib/emblems.mjs';
import { buildSite } from './support/build-site.mjs';

let built;
before(async () => {
  built = await buildSite();
});
after(() => built?.remove());

test('the hero opens with the chosen emblem, sized so that nothing shifts', async () => {
  const html = await built.read('index.html');
  const hero = html.slice(html.indexOf('<section class="hero">'), html.indexOf('<h1>'));
  assert.match(
    hero,
    new RegExp(`<img class="emblem" src="/emblem/thurbeen-${site.emblem}\\.svg" width="286" height="70" alt="Thurbeen logo"`),
  );
});

test('the served emblem is the chosen drawing', async () => {
  const served = await built.read(`emblem/thurbeen-${site.emblem}.svg`);
  assert.equal(served.trim(), drawEmblems()[site.emblem].trim());
});

test('letters are hidden by fill, which SVG applies to a tspan', () => {
  assert.match(drawEmblems().boot, /@keyframes a-type\{from\{fill-opacity:0\}\}/);
});

test('a lead shows its logo beside its name, and a lead without one shows none', async () => {
  const html = await built.read('index.html');
  const leads = html.match(/<li class="lead">.*?<\/li>/gs);
  site.leads.forEach((lead, i) => {
    const inView = lead.logoInView ? ` style="--logo:url(/logo/${lead.logo});--logo-in-view:url(/logo/${lead.logoInView})"` : '';
    const logo = lead.logo ? `<img class="mark" src="/logo/${lead.logo}" width="64" height="64" alt=""${inView}>` : '';
    assert.ok(leads[i].includes(`<h3>${logo}${lead.name}</h3>`), lead.name);
  });
  assert.equal(site.leads[0].logo, 'thurbox-mark-boot.svg');
});

for (const name of ['thurcast', 'vega']) {
  test(`the ${name} lead rests on the still logo and plays the animated one`, async () => {
    const lead = site.leads.find((candidate) => candidate.name === name);
    const still = await built.read(`logo/${lead.logo}`);
    const animated = await built.read(`logo/${lead.logoInView}`);
    assert.doesNotMatch(still, /data-a/);
    assert.doesNotMatch(animated, /<script|\son\w+=|href=|url\(|@import|<foreignObject|infinite/i);
    assert.match(animated, /@media \(prefers-reduced-motion:reduce\)\{\[data-a\]\{animation:none\}\}/);
  });
}

test('the page for a wrong address opens with the mark alone', async () => {
  assert.match(
    await built.read('404.html'),
    /<section class="hero">.*<img class="mark" src="\/logo\/thurbeen-mark-boot\.svg" width="64" height="64" alt="Thurbeen logo">\s*<h1>/s,
  );
});

test('the header keeps the still mark', async () => {
  for (const page of ['index.html', '404.html']) {
    const html = await built.read(page);
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    assert.match(header, /src="\/mark\.svg"/);
    assert.doesNotMatch(header, /\/logo\//);
  }
});

test('the served marks are the drawn ones', async () => {
  for (const [file, svg] of Object.entries(drawMarks())) assert.equal(await built.read(`logo/${file}`), svg);
});

const drawings = {
  ...Object.fromEntries(Object.entries(drawEmblems()).map(([name, svg]) => [`_includes/emblem/thurbeen-${name}.svg`, svg])),
  ...Object.fromEntries(Object.entries(drawMarks()).map(([file, svg]) => [`logo/${file}`, svg])),
};

for (const [path, svg] of Object.entries(drawings)) {
  test(`${path} is self-contained and stays still under reduced motion`, () => {
    assert.doesNotMatch(svg, /<script|\son\w+=|href=|url\(|@import|<foreignObject/i);
    assert.deepEqual(svg.match(/https?:\/\/[^"]*/g), ['http://www.w3.org/2000/svg']);
    assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\[data-a\]\{animation:none\}\}/);
  });

  test(`${path} is the one the generator draws`, async () => {
    assert.equal(await readFile(new URL(`../src/${path}`, import.meta.url), 'utf8'), svg);
  });
}
