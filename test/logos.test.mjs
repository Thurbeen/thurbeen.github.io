import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import site from '../src/_data/site.json' with { type: 'json' };
import { drawBoot } from '../lib/boot.mjs';
import { drawFilms } from '../lib/films.mjs';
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

test('a lead shows its logo beside its name', async () => {
  const html = await built.read('index.html');
  const leads = html.match(/<li class="lead">.*?<\/li>/gs);
  site.leads.forEach(({ name }, i) => {
    assert.ok(leads[i].includes(`<h3><span class="mark"><img class="film film-${name}" src="/logo/${name}-film.svg" alt=""></span>${name}</h3>`), name);
  });
});

const MOST_CHANGES_PER_SECOND = 12;
const ROW_HEIGHT = 80;
const films = drawFilms();

for (const { name } of site.leads) {
  const { svg, css, frames } = films[name];

  test(`the ${name} logo never stops, and changes few times a second`, () => {
    const [, seconds] = css.match(new RegExp(`\\.film-${name}\\{animation:film-${name} ([\\d.]+)s step-end infinite\\}`));
    const changes = css.match(/%\{/g).length;
    assert.ok(changes > 1);
    assert.ok(changes / seconds <= MOST_CHANGES_PER_SECOND, `${changes / seconds} changes a second`);
  });

  test(`the ${name} logo moves only for a reader who accepts motion, and rests on its still mark`, async () => {
    assert.match(css, /^@media \(prefers-reduced-motion:no-preference\)\{/);
    const mark = await readFile(new URL(`../src/logo/${name}-mark.svg`, import.meta.url), 'utf8');
    assert.equal(frames[0], mark.slice(mark.indexOf('>') + 1, mark.lastIndexOf('</svg>')).trim());
  });

  test(`the ${name} film shows each of its pictures, and none that it lacks`, () => {
    const shown = new Set([...css.matchAll(/translate:0 -?(\d+)(?:em)?/g)].map(([, row]) => Number(row)));
    assert.deepEqual([...shown].sort((a, b) => a - b), frames.map((_, row) => row).slice(1));
    assert.match(svg, new RegExp(`viewBox="0 0 64 ${frames.length * ROW_HEIGHT}"`));
    assert.doesNotMatch(svg, /<style|<animate/);
  });

  test(`the ${name} film draws its pictures in the order of its styles`, () => {
    const parts = Object.fromEntries([...svg.matchAll(/<g id="(p\d+)">(.*?)<\/g>(?=\n(?:<g id|<\/defs>))/gs)].map(([, id, part]) => [id, part]));
    const drawn = svg.slice(svg.indexOf('</defs>')).split(/<g transform="translate\(0 \d+\)">/).slice(1);
    assert.deepEqual(
      drawn.map((picture) => picture.slice(0, picture.lastIndexOf('</g>')).replace(/<use href="#(p\d+)"\/>/g, (_, id) => parts[id])),
      frames,
    );
    assert.deepEqual([...svg.matchAll(/<g transform="translate\(0 (\d+)\)">/g)].map(([, y]) => Number(y)), frames.map((_, row) => row * ROW_HEIGHT));
  });

  test(`the styles of the ${name} film are served`, async () => {
    const flat = (text) => text.replace(/\s+/g, '');
    assert.ok(flat(await built.read('css/site.css')).includes(flat(css)));
  });
}

test('a lead shows one picture of its film at a time, on rows that common zoom levels keep on whole pixels', async () => {
  const styles = await built.read('css/site.css');
  assert.match(styles, /\.mark \{ flex: none; height: 64px; overflow: hidden; line-height: 0; \}/);
  assert.match(styles, /\.film \{ display: block; width: 64px; max-width: none; height: auto; font-size: 80px; \}/);
  for (let zoom = 50; zoom <= 300; zoom += 5) assert.equal((ROW_HEIGHT * zoom) % 100, 0);
});

test('the header keeps the still mark', async () => {
  for (const page of ['index.html', '404.html']) {
    const html = await built.read(page);
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    assert.match(header, /src="\/mark\.svg"/);
    assert.doesNotMatch(header, /\/logo\//);
  }
});

const boot = Object.entries(drawBoot());
const drawings = [...boot, ...Object.entries(films).map(([name, { svg }]) => [`${name}-film.svg`, svg])];

for (const [file, svg] of boot) {
  test(`${file} stays still under reduced motion`, () => {
    assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\[data-a\]\{animation:none\}\}/);
  });
}

for (const [file, svg] of drawings) {
  test(`${file} is self-contained`, () => {
    assert.doesNotMatch(svg, /<script|\son\w+=|href="[^#]|url\(|@import|<foreignObject/i);
    assert.deepEqual(svg.match(/https?:\/\/[^"]*/g), ['http://www.w3.org/2000/svg']);
  });

  test(`${file} is the one the generator draws`, async () => {
    assert.equal(await readFile(new URL(`../src/logo/${file}`, import.meta.url), 'utf8'), svg);
  });
}
