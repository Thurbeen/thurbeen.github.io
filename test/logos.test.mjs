import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import site from '../src/_data/site.json' with { type: 'json' };
import { files, GROUNDS, INK, LOOP_SECONDS } from '../lib/family.mjs';
import { drawFilms } from '../lib/films.mjs';
import { buildSite } from './support/build-site.mjs';
import { contrast, scanlineOpacity, themeColours } from './support/contrast.mjs';

let built;
before(async () => {
  built = await buildSite();
});
after(() => built?.remove());

const PAGES = ['index.html', '404.html'];
const LEADS = site.leads.map(({ name }) => name);
const FILMED = ['thurbeen', ...LEADS];
const forGround = (dark, light) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${dark}">${light}</picture>`;
const filmOf = (name, alt) => forGround(`/logo/${name}-film-dark.svg`, `<img class="film film-${name}" src="/logo/${name}-film-light.svg" alt="${alt}">`);
const drawingOf = (svg) => svg.slice(svg.indexOf('>') + 2, svg.lastIndexOf('\n</svg>'));

for (const page of PAGES) {
  test(`${page} opens with the Thurbeen mark alone, which plays its loop once`, async () => {
    const html = await built.read(page);
    const hero = html.slice(html.indexOf('<section class="hero'), html.indexOf('<h1>'));
    assert.ok(hero.includes(`<span class="mark hero-mark">${filmOf('thurbeen', 'Thurbeen logo')}</span>`));
    assert.match(await built.read('css/site.css'), /\.hero-mark \.film \{ width: 112px; font-size: 140px; animation-iteration-count: 1; \}/);
  });

  test(`the header of ${page} keeps the still mark, for a light and a dark page`, async () => {
    const html = await built.read(page);
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    assert.ok(header.includes(forGround('/brand/thurbeen/mark-dark.svg', '<img src="/brand/thurbeen/mark-light.svg" alt="" class="nav-brand-mark" width="26" height="26">')));
    assert.equal(header.match(/<img/g).length, 1);
  });
}

test('a lead shows its logo beside its name', async () => {
  const html = await built.read('index.html');
  const leads = html.match(/<li class="lead">.*?<\/li>/gs);
  assert.deepEqual(LEADS, ['thurbox', 'thurcast', 'vega']);
  LEADS.forEach((name, i) => {
    assert.ok(leads[i].includes(`<h3><span class="mark">${filmOf(name, '')}</span>${name}</h3>`), name);
  });
});

test('the tab icon is the Thurbeen mark on its plate', async () => {
  assert.match(await built.read('index.html'), /<link rel="icon" href="\/brand\/thurbeen\/icon\.svg" type="image\/svg\+xml">/);
  assert.match(await built.read('brand/thurbeen/icon.svg'), /<rect width="64" height="64" rx="14" fill="#1a080a"\/>/);
});

test('the site serves the drawn sets as they are committed', async () => {
  for (const file of ['thurbeen/icon.svg', 'thurbeen/mark-light.svg', 'thurbeen/mark-dark.svg', 'vega/logo-animated-dark.svg']) {
    assert.equal(await built.read(`brand/${file}`), await readFile(new URL(`../brand/${file}`, import.meta.url), 'utf8'), file);
  }
});

const MOST_CHANGES_PER_SECOND = 12;
const ROW_HEIGHT = 80;
const HERO_ROW_HEIGHT = 140;
const WORKER_COLOURS = ['#6eff6e', '#ffb627', '#ff5c54'];
const LAST_WORKER_RESTS_AT = 3.4;
const ROUNDING_OF_A_PERCENT = (0.01 / 100) * LOOP_SECONDS;
const films = drawFilms();
const changesOf = (css) => [...css.matchAll(/([\d.]+)%\{translate:0 -?(\d+)(?:em)?\}/g)].map(([, percent, row]) => ({ second: (Number(percent) / 100) * LOOP_SECONDS, row: Number(row) }));
const lights = (picture, colour) => picture.includes(`fill="${colour}" stroke="${colour}" stroke-width="2.2"`);

test('a film is drawn for the Thurbeen mark and each lead, and for no other project', () => {
  assert.deepEqual(Object.keys(films), FILMED);
});

for (const name of FILMED) {
  const { css, light, dark } = films[name];

  test(`the ${name} film repeats its loop of ${LOOP_SECONDS} seconds where the page lets it`, () => {
    assert.ok(css.includes(`.film-${name}{animation:film-${name} ${LOOP_SECONDS}s step-end infinite}`));
  });

  test(`the ${name} film changes few times a second`, () => {
    const changes = changesOf(css);
    assert.ok(changes.length > 1);
    changes.slice(1).forEach(({ second }, i) => {
      const apart = second - changes[i].second;
      assert.ok(apart >= 1 / MOST_CHANGES_PER_SECOND - ROUNDING_OF_A_PERCENT, `two changes ${apart} seconds apart, at ${second}`);
    });
  });

  test(`the ${name} logo moves only for a reader who accepts motion, and rests on its still mark`, () => {
    assert.match(css, /^@media \(prefers-reduced-motion:no-preference\)\{/);
    assert.equal(light.frames[0], drawingOf(files(name)['mark-light.svg']));
    assert.equal(dark.frames[0], drawingOf(files(name)['mark-dark.svg']));
  });

  test(`the ${name} film follows the loop of the family: its idea moves, its workers light in turn, then it rests`, () => {
    const changes = changesOf(css);
    const firstLit = WORKER_COLOURS.map((colour) => changes.find(({ row }) => lights(dark.frames[row], colour)).second);
    assert.deepEqual(firstLit, [...firstLit].sort((a, b) => a - b));
    assert.equal(new Set(firstLit).size, 3);
    assert.ok(changes[1].second < firstLit[0], 'the idea moves before the first worker lights');
    assert.deepEqual(changes[0], { second: 0, row: 0 });
    assert.equal(changes.at(-1).row, 0);
    assert.ok(changes.at(-1).second <= LAST_WORKER_RESTS_AT + 1 / MOST_CHANGES_PER_SECOND, `still moving at ${changes.at(-1).second}`);
  });

  for (const [ground, { svg, frames }] of Object.entries({ light, dark })) {
    const file = `${name}-film-${ground}.svg`;

    test(`${file} shows each of its pictures, and none that it lacks`, () => {
      const shown = new Set(changesOf(css).map(({ row }) => row));
      assert.deepEqual([...shown].sort((a, b) => a - b), frames.map((_, row) => row));
      assert.match(svg, new RegExp(`viewBox="0 0 64 ${frames.length * ROW_HEIGHT}"`));
      assert.doesNotMatch(svg, /animation|@keyframes|<animate|<style|class=/);
    });

    test(`${file} draws its pictures in the order of its styles`, () => {
      const parts = Object.fromEntries([...svg.matchAll(/<g id="(p\d+)">(.*?)<\/g>(?=\n(?:<g id|<\/defs>))/gs)].map(([, id, part]) => [id, part]));
      const drawn = svg.slice(svg.indexOf('</defs>')).split(/<g transform="translate\(0 \d+\)">/).slice(1);
      assert.deepEqual(
        drawn.map((picture) => picture.slice(0, picture.lastIndexOf('</g>')).replace(/<use href="#(p\d+)"\/>/g, (_, id) => parts[id])),
        frames,
      );
      assert.deepEqual([...svg.matchAll(/<g transform="translate\(0 (\d+)\)">/g)].map(([, y]) => Number(y)), frames.map((_, row) => row * ROW_HEIGHT));
    });

    test(`${file} is self-contained`, () => {
      assert.doesNotMatch(svg, /<script|\son\w+=|href="[^#]|url\(|@import|<foreignObject/i);
      assert.deepEqual(svg.match(/https?:\/\/[^"]*/g), ['http://www.w3.org/2000/svg']);
    });

    test(`${file} is the one the generator draws, and the site serves it`, async () => {
      assert.equal(await readFile(new URL(`../src/logo/${file}`, import.meta.url), 'utf8'), svg);
      assert.equal(await built.read(`logo/${file}`), svg);
    });
  }

  test(`the two ${name} films change picture at the same moments`, () => {
    assert.deepEqual(changesOf(light.css), changesOf(dark.css));
    assert.equal(light.css, css);
    assert.notDeepEqual(light.frames, dark.frames);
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
  assert.match(styles, /\.hero-mark\.mark \{ width: 112px; height: 112px; \}/);
  for (let zoom = 50; zoom <= 300; zoom += 5) {
    for (const row of [ROW_HEIGHT, HERO_ROW_HEIGHT]) assert.equal((row * zoom) % 100, 0);
  }
  assert.ok(styles.includes(`font-size: ${HERO_ROW_HEIGHT}px`));
});

const MINIMUM_CONTRAST = 3;
const FAINTEST_STAR = 0.7;
const hexColours = (text) => [...new Set(text.match(/#[0-9a-f]{6}/g))];
const blend = (over, under, opacity) =>
  `#${[1, 3, 5].map((at) => Math.round(parseInt(over.slice(at, at + 2), 16) * opacity + parseInt(under.slice(at, at + 2), 16) * (1 - opacity)).toString(16).padStart(2, '0')).join('')}`;

for (const name of FILMED) {
  for (const ground of ['dark', 'light']) {
    const mark = files(name)[`mark-${ground}.svg`];

    test(`the ${name} mark stands free on a ${ground} page`, () => {
      for (const [, width] of mark.matchAll(/<rect[^>]*\swidth="([\d.]+)"/g)) assert.ok(Number(width) < 60, `a plate ${width} wide`);
    });

    test(`the parts of the ${name} mark that keep one colour on a ${ground} page stand on ink`, () => {
      assert.ok(mark.includes(`fill="${INK}"`));
      const free = [GROUNDS.light.line, GROUNDS.light.free];
      for (const colour of hexColours(mark).filter((hex) => hex !== INK && !free.includes(hex))) {
        assert.ok(contrast(colour, INK, 0) >= MINIMUM_CONTRAST, `${colour} on ink`);
      }
    });
  }
}

for (const theme of ['dark', 'light']) {
  test(`the parts of the marks that stand on the page are clear in the ${theme} theme`, () => {
    const page = themeColours(theme);
    const { line, free, freeStates } = GROUNDS[theme];
    for (const background of ['bg-primary', 'bg-secondary'].map((name) => page[name])) {
      for (const [part, colour] of Object.entries({ line, free, ...freeStates })) {
        const ratio = contrast(colour, background, scanlineOpacity(theme));
        assert.ok(ratio >= MINIMUM_CONTRAST, `${part} on ${background}: ${ratio.toFixed(2)}`);
      }
    }
    const faintStar = blend(free, page['bg-primary'], FAINTEST_STAR);
    assert.ok(contrast(faintStar, page['bg-primary'], scanlineOpacity(theme)) >= MINIMUM_CONTRAST);
  });
}

test('the star of the VEGA mark is the part that takes the free colour, and never fades below the faintest that is clear', () => {
  for (const ground of ['dark', 'light']) {
    const { frames } = films.vega[ground];
    const stars = frames.map((picture) => picture.match(new RegExp(`<path[^>]*fill="${GROUNDS[ground].free}"(?: opacity="([\\d.]+)")?`)));
    for (const star of stars) assert.ok(Number(star[1] ?? 1) >= FAINTEST_STAR);
  }
});
