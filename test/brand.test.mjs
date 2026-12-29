import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { files, MARKS } from '../lib/family.mjs';
import { contrast, scanlineOpacity, themeColours } from './support/contrast.mjs';

const NAMES = ['thurbeen', 'thurbox', 'thurcast', 'vega', 'thurstack'];
const GROUNDS = ['light', 'dark'];
const DRAWN = [
  ...GROUNDS.flatMap((ground) => [`mark-${ground}.svg`, `mark-animated-${ground}.svg`, `logo-${ground}.svg`, `logo-animated-${ground}.svg`]),
  'mark-mono.svg',
  'icon.svg',
];
const ICON_PIXELS = 256;
const PNG_SIGNATURE = '89504e470d0a1a0a';
const HIDDEN_AT_REST = ['lit', 'turn', 'pulse'];
const MOTION = /@media \(prefers-reduced-motion:no-preference\)\{\n.*?\n\}\n/s;

const committed = (name, file) => readFile(new URL(`../brand/${name}/${file}`, import.meta.url));
const styleOf = (svg) => svg.match(/<style>\n(.*?)<\/style>\n/s);
const shownAtRest = (animated) =>
  animated
    .replace(styleOf(animated)[0], '')
    .replace(/<g class="turn turn\d">.*?<\/g>|<[^>]*class="(?:lit|turn|pulse) [^>]*\/>/g, '')
    .replace(/ class="[^"]*"/g, '');

test('the family is the five projects', () => {
  assert.deepEqual(Object.keys(MARKS), NAMES);
});

test('the rules name every file of a set', async () => {
  const rules = await readFile(new URL('../brand/README.md', import.meta.url), 'utf8');
  for (const file of [...DRAWN, 'icon.png']) assert.ok(rules.includes(`\`${file}\``), file);
});

for (const name of NAMES) {
  test(`the ${name} set has the file names of every set`, async () => {
    assert.deepEqual((await readdir(new URL(`../brand/${name}/`, import.meta.url))).sort(), [...DRAWN, 'icon.png'].sort());
    assert.deepEqual(Object.keys(files(name)).sort(), [...DRAWN].sort());
  });

  test(`the ${name} set is the one the generator draws`, async () => {
    for (const [file, svg] of Object.entries(files(name))) assert.equal(String(await committed(name, file)), svg, file);
  });

  test(`the ${name} icon.png is a square of ${ICON_PIXELS} pixels`, async () => {
    const png = await committed(name, 'icon.png');
    assert.equal(png.subarray(0, 8).toString('hex'), PNG_SIGNATURE);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [ICON_PIXELS, ICON_PIXELS]);
  });

  for (const file of DRAWN) {
    test(`${name}/${file} loads nothing from outside`, () => {
      const svg = files(name)[file];
      assert.doesNotMatch(svg, /href|url\(|@import|<script|<foreignObject|\son\w+=/i);
      assert.deepEqual(svg.match(/https?:\/\/[^"]*/g), ['http://www.w3.org/2000/svg']);
    });
  }

  for (const ground of GROUNDS) {
    for (const kind of ['mark', 'logo']) {
      test(`${name}/${kind}-animated-${ground}.svg at rest looks like ${kind}-${ground}.svg`, () => {
        const animated = files(name)[`${kind}-animated-${ground}.svg`];
        const [, style] = styleOf(animated);
        const atRest = style.replace(MOTION, '');
        assert.notEqual(atRest, style);
        assert.doesNotMatch(atRest, /animation/);
        const hidden = atRest.match(/^(.*)\{opacity:0\}$/m)?.[1].split(',') ?? [];
        const needHiding = HIDDEN_AT_REST.filter((part) => animated.includes(`class="${part} `));
        assert.ok(needHiding.length > 0);
        for (const part of needHiding) assert.ok(hidden.includes(`.${part}`), `.${part} is shown at rest`);
        assert.equal(shownAtRest(animated), files(name)[`${kind}-${ground}.svg`]);
      });
    }

    test(`${name}/mark-${ground}.svg and its logo do not move`, () => {
      for (const file of [`mark-${ground}.svg`, `logo-${ground}.svg`, 'mark-mono.svg', 'icon.svg']) {
        assert.doesNotMatch(files(name)[file], /<style|class=|<animate/, file);
      }
    });
  }
}

const MINIMUM_CONTRAST = 3;
const WHITE = '#ffffff';
const lightPage = themeColours('light');
const clearOn = (colour, ground, scanlines) => contrast(colour, ground, scanlines) >= MINIMUM_CONTRAST;
const clearOnLight = (colour) =>
  clearOn(colour, WHITE, 0) && ['bg-primary', 'bg-secondary'].every((ground) => clearOn(colour, lightPage[ground], scanlineOpacity('light')));
const FREE_PARTS = {
  pulse: /class="pulse[^>]*stroke="(#[0-9a-f]{6})"/g,
  'ring of a lit worker': /class="lit[^>]*stroke="(#[0-9a-f]{6})"/g,
  card: /<path[^>]*stroke="(#[0-9a-f]{6})" stroke-width="2\.5" stroke-linecap="round"/g,
  tree: /stroke="(#[0-9a-f]{6})" stroke-width="1\.8"/g,
  star: /<path(?: class="twinkle")? d="[^"]*Z" fill="(#[0-9a-f]{6})"\/>/g,
};
const FREE_PARTS_OF = {
  thurbeen: { tree: 1, 'ring of a lit worker': 3 },
  thurbox: { tree: 1, 'ring of a lit worker': 3 },
  thurcast: { tree: 1, 'ring of a lit worker': 3 },
  vega: { tree: 1, 'ring of a lit worker': 3, pulse: 3, star: 1 },
  thurstack: { tree: 1, 'ring of a lit worker': 3, card: 2 },
};
const MOVING_ONLY = ['pulse', 'ring of a lit worker'];
const drawingOf = (svg) => svg.slice(svg.lastIndexOf('>\n', svg.lastIndexOf('\n</svg>') - 2) + 2, svg.lastIndexOf('\n</svg>'));

for (const name of NAMES) {
  for (const moves of ['', '-animated']) {
    test(`every part of ${name}/mark${moves}-light.svg that stands free is clear on white and on the light page`, () => {
      const drawing = drawingOf(files(name)[`mark${moves}-light.svg`]);
      for (const [part, count] of Object.entries(FREE_PARTS_OF[name])) {
        const colours = [...drawing.matchAll(FREE_PARTS[part])].map(([, colour]) => colour);
        assert.equal(colours.length, moves || !MOVING_ONLY.includes(part) ? count : 0, part);
        for (const colour of colours) assert.ok(clearOnLight(colour), `${part} in ${colour}`);
      }
    });

    test(`${name}/logo${moves}-light.svg is that mark, then a name and a cursor that are clear on white and on the light page`, () => {
      const mark = drawingOf(files(name)[`mark${moves}-light.svg`]);
      const logo = drawingOf(files(name)[`logo${moves}-light.svg`]);
      assert.ok(logo.startsWith(mark));
      const colours = [...new Set(logo.slice(mark.length).match(/#[0-9a-f]{6}/g))];
      assert.ok(colours.length >= 2);
      for (const colour of colours) assert.ok(clearOnLight(colour), colour);
    });
  }
}
