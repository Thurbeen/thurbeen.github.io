import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import site from '../src/_data/site.json' with { type: 'json' };
import { drawBoot } from '../lib/boot.mjs';
import { drawLoops } from '../lib/loops.mjs';
import { buildSite } from './support/build-site.mjs';

let built;
before(async () => {
  built = await buildSite();
});
after(() => built?.remove());

for (const page of ['index.html', '404.html']) {
  test(`${page} opens with the Thurbeen mark alone, still when motion is reduced`, async () => {
    const html = await built.read(page);
    const hero = html.slice(html.indexOf('<section class="hero'), html.indexOf('<h1>'));
    assert.ok(hero.includes('<source media="(prefers-reduced-motion: reduce)" srcset="/mark.svg">'));
    assert.ok(hero.includes('<img src="/logo/thurbeen-mark-boot.svg" alt="Thurbeen logo" class="hero-mark" width="112" height="112">'));
  });
}

test('letters are hidden by fill, which SVG applies to a tspan', () => {
  assert.match(drawBoot()['thurbeen-mark-boot.svg'], /@keyframes a-type\{from\{fill-opacity:0\}\}/);
});

test('a lead shows its logo beside its name, moving, or still when motion is reduced', async () => {
  const html = await built.read('index.html');
  const leads = html.match(/<li class="lead">.*?<\/li>/gs);
  site.leads.forEach(({ name, logo, logoLoop }, i) => {
    const picture =
      `<picture><source media="(prefers-reduced-motion: reduce)" srcset="/logo/${logo}">` +
      `<img class="mark" src="/logo/${logoLoop}" width="64" height="64" alt="" style="--still:url(/logo/${logo})"></picture>`;
    assert.ok(leads[i].includes(`<h3>${picture}${name}</h3>`), name);
  });
});

for (const { name, logo, logoLoop } of site.leads) {
  test(`the ${name} logo never stops, and its still form never moves`, async () => {
    assert.doesNotMatch(await built.read(`logo/${logo}`), /<style|<animate|<script/);
    const animations = (await built.read(`logo/${logoLoop}`)).match(/animation:(?!none)[^;}]+/g);
    assert.ok(animations.length > 0);
    for (const animation of animations) assert.match(animation, / infinite$/);
  });
}

test('the header keeps the still mark', async () => {
  for (const page of ['index.html', '404.html']) {
    const html = await built.read(page);
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    assert.match(header, /src="\/mark\.svg"/);
    assert.doesNotMatch(header, /\/logo\//);
  }
});

const drawings = { ...drawBoot(), ...drawLoops() };

for (const [file, svg] of Object.entries(drawings)) {
  test(`${file} is self-contained and stays still under reduced motion`, () => {
    assert.doesNotMatch(svg, /<script|\son\w+=|href=|url\(|@import|<foreignObject/i);
    assert.deepEqual(svg.match(/https?:\/\/[^"]*/g), ['http://www.w3.org/2000/svg']);
    assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{(\[data-a\]|\*)\{animation:none(!important)?\}\}/);
  });

  test(`${file} is the one the generator draws`, async () => {
    assert.equal(await readFile(new URL(`../src/logo/${file}`, import.meta.url), 'utf8'), svg);
  });
}
