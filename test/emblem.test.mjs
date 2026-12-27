import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import site from '../src/_data/site.json' with { type: 'json' };
import { drawEmblems } from '../lib/emblems.mjs';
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

for (const [name, svg] of Object.entries(drawEmblems())) {
  test(`the ${name} emblem is self-contained and stays still under reduced motion`, () => {
    assert.doesNotMatch(svg, /<script|\son\w+=|href=|url\(|@import|<foreignObject/i);
    assert.deepEqual(svg.match(/https?:\/\/[^"]*/g), ['http://www.w3.org/2000/svg']);
    assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\[data-a\]\{animation:none\}\}/);
  });

  test(`the committed ${name} emblem is the one the generator draws`, async () => {
    assert.equal(await readFile(new URL(`../src/_includes/emblem/thurbeen-${name}.svg`, import.meta.url), 'utf8'), svg);
  });
}
