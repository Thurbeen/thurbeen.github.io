import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import site from '../src/_data/site.json' with { type: 'json' };
import { drawBoot } from '../lib/boot.mjs';
import { drawFilms } from '../lib/films.mjs';
import { drawMarks, drawStill, FREE_COLOURS } from '../lib/marks.mjs';
import { buildSite } from './support/build-site.mjs';
import { contrast, scanlineOpacity, themeColours } from './support/contrast.mjs';

let built;
before(async () => {
  built = await buildSite();
});
after(() => built?.remove());

for (const page of ['index.html', '404.html']) {
  test(`${page} opens with the Thurbeen mark alone, still when motion is reduced`, async () => {
    const html = await built.read(page);
    const hero = html.slice(html.indexOf('<section class="hero'), html.indexOf('<h1>'));
    assert.ok(hero.includes('<source media="(prefers-reduced-motion: reduce)" srcset="/logo/thurbeen-mark.svg">'));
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
const marks = drawMarks();

for (const { name } of site.leads) {
  const { svg, css, frames } = films[name];

  test(`the ${name} logo never stops, and changes few times a second`, () => {
    const [, seconds] = css.match(new RegExp(`\\.film-${name}\\{animation:film-${name} ([\\d.]+)s step-end infinite\\}`));
    const changes = css.match(/%\{/g).length;
    assert.ok(changes > 1);
    assert.ok(changes / seconds <= MOST_CHANGES_PER_SECOND, `${changes / seconds} changes a second`);
  });

  test(`the ${name} logo moves only for a reader who accepts motion, and rests on its still mark`, () => {
    assert.match(css, /^@media \(prefers-reduced-motion:no-preference\)\{/);
    assert.equal(frames[0], marks[name]);
  });

  test(`the ${name} film shows each of its pictures, and none that it lacks`, () => {
    const shown = new Set([...css.matchAll(/translate:0 -?(\d+)(?:em)?/g)].map(([, row]) => Number(row)));
    assert.deepEqual([...shown].sort((a, b) => a - b), frames.map((_, row) => row).slice(1));
    assert.match(svg, new RegExp(`viewBox="0 0 64 ${frames.length * ROW_HEIGHT}"`));
    assert.doesNotMatch(svg, /animation|@keyframes|<animate/);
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
    assert.deepEqual(header.match(/src="[^"]*"/g), ['src="/logo/thurbeen-mark.svg"']);
  }
});

test('the tab icon keeps its plate, as the thurbox one does', async () => {
  assert.match(await built.read('index.html'), /<link rel="icon" href="\/mark\.svg"/);
  assert.match(await built.read('mark.svg'), /<rect width="64" height="64" rx="14" fill="#1a080a"\/>/);
});

const INK = '#1a080a';
const MINIMUM_CONTRAST = 3;
const FAINTEST_STAR = 0.7;
const hexColours = (text) => [...new Set(text.match(/#[0-9a-f]{6}/g))];
const blend = (over, under, opacity) =>
  `#${[1, 3, 5].map((at) => Math.round(parseInt(over.slice(at, at + 2), 16) * opacity + parseInt(under.slice(at, at + 2), 16) * (1 - opacity)).toString(16).padStart(2, '0')).join('')}`;

for (const [name, mark] of Object.entries({ ...marks, boot: drawBoot()['thurbeen-mark-boot.svg'] })) {
  test(`the ${name} mark stands free on the page`, () => {
    for (const [, width] of mark.matchAll(/<rect[^>]*\swidth="([\d.]+)"/g)) assert.ok(Number(width) < 60, `a plate ${width} wide`);
  });

  test(`the parts of the ${name} mark that keep one colour stand on ink`, () => {
    assert.ok(mark.includes(`fill="${INK}"`));
    const free = /<(g|path)[^>]*class="(?:line|star)"[^>]*>/g;
    for (const colour of hexColours(mark.replace(free, '')).filter((hex) => hex !== INK)) {
      assert.ok(contrast(colour, INK, 0) >= MINIMUM_CONTRAST, `${colour} on ink`);
    }
    assert.ok(mark.match(free).length > 0);
  });
}

for (const theme of ['dark', 'light']) {
  test(`the parts of the marks that stand on the page are clear in the ${theme} theme`, () => {
    const page = themeColours(theme);
    for (const background of ['bg-primary', 'bg-secondary'].map((name) => page[name])) {
      for (const [part, colours] of Object.entries(FREE_COLOURS)) {
        const ratio = contrast(colours[theme], background, scanlineOpacity(theme));
        assert.ok(ratio >= MINIMUM_CONTRAST, `${part} on ${background}: ${ratio.toFixed(2)}`);
      }
    }
    const faintStar = blend(FREE_COLOURS.star[theme], page['bg-primary'], FAINTEST_STAR);
    assert.ok(contrast(faintStar, page['bg-primary'], scanlineOpacity(theme)) >= MINIMUM_CONTRAST);
  });
}

test('the Thurcast box is dark inside, as the thurbox one', () => {
  assert.match(marks.thurcast, /<rect x="10\.5" y="5\.5" width="43" height="31" rx="8" fill="#1a080a"/);
});

const PLATE = /<rect (?:width="64" height="64"|x="\.75" y="\.75")[^>]*\/>/;
const shapesOf = (text) =>
  text
    .replace(PLATE, '')
    .replace(' transform="translate(0 1)"', '')
    .replace(/ class="\w+"/g, '')
    .replace(/#[0-9a-f]{6}/g, '')
    .replace(/(<rect x="10\.5"[^>]*fill=")none"/, '$1"')
    .trim();
const sources = { thurbeen: 'mark.svg', thurbox: 'logo/thurbox-mark.svg', thurcast: 'logo/thurcast-mark.svg', vega: 'logo/vega-mark.svg' };

for (const [name, file] of Object.entries(sources)) {
  test(`the ${name} mark keeps every shape of its source`, async () => {
    const source = await readFile(new URL(`../src/${file}`, import.meta.url), 'utf8');
    assert.equal(shapesOf(marks[name]), shapesOf(source.slice(source.indexOf('>') + 1, source.lastIndexOf('</svg>'))));
  });
}

test('the prompt of the Thurbeen mark stands on ink, also while the mark draws itself', () => {
  for (const mark of [marks.thurbeen, drawBoot()['thurbeen-mark-boot.svg']]) {
    assert.ok(mark.includes(`<rect x="6" y="7" width="52" height="27" rx="8" fill="${INK}"/>`));
  }
});

const boot = Object.entries(drawBoot());
const drawings = [...boot, ['thurbeen-mark.svg', drawStill()], ...Object.entries(films).map(([name, { svg }]) => [`${name}-film.svg`, svg])];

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

  test(`${file} takes its free colours from the theme`, () => {
    const [, dark] = svg.match(/@media \(prefers-color-scheme:dark\)\{((?:\.\w+\{[^}]*\})+)\}/);
    const parts = [...new Set([...svg.matchAll(/ class="(\w+)"/g)].map(([, part]) => part))];
    assert.ok(parts.includes('line'));
    for (const part of parts) {
      const [, paint] = svg.match(new RegExp(` class="${part}" (stroke|fill)="${FREE_COLOURS[part].light}"`));
      assert.ok(dark.includes(`.${part}{${paint}:${FREE_COLOURS[part].dark}}`), part);
    }
  });

  test(`${file} is the one the generator draws`, async () => {
    assert.equal(await readFile(new URL(`../src/logo/${file}`, import.meta.url), 'utf8'), svg);
  });
}
