import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { buildSite } from './support/build-site.mjs';
import { asset, release, repo, serveGithubApi } from './support/github-api.mjs';
import { drawVideo } from './support/video.mjs';

const MINIMUM_TEXT_CONTRAST = 4.5;
const MINIMUM_OUTLINE_CONTRAST = 3;
const SCANLINE_SHARE = 1 / 3;
const FONTS = ['inter', 'jetbrains-mono', 'press-start-2p'];
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8');

const css = await read('thurbox/css/variables.css');
let api;
let built;
let served;
before(async () => {
  api = await serveGithubApi({
    repos: [repo('with-demo')],
    releases: { 'with-demo': [release('v1.0.0', '2026-12-20T10:00:00Z', [asset(1, 'demo.mp4', '2026-12-20T10:00:00Z', await drawVideo('320x200'))])] },
  });
  built = await buildSite({ apiUrl: api.url });
  served = await built.read('css/site.css');
});
after(() => Promise.all([built?.remove(), api?.close()]));

const themeBlock = (theme) => css.match(new RegExp(`:root \\{([^}]*)color-scheme:\\s*${theme};`))[1];

function themeColours(theme) {
  return Object.fromEntries([...themeBlock(theme).matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,6});/g)].map(([, name, hex]) => [name, hex.length === 4 ? hex.replace(/\w/g, '$&$&') : hex]));
}

function luminance(hex, brightness = 1) {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => (parseInt(hex.slice(start, start + 2), 16) / 255) * brightness)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const scanlineOpacity = (theme) => Number(themeBlock(theme).match(/--scanline: rgb\(0, 0, 0, (0\.\d+)\);/)[1]);

function contrast(one, other, opacity) {
  const behindScanlines = (hex) => (1 - SCANLINE_SHARE) * luminance(hex) + SCANLINE_SHARE * luminance(hex, 1 - opacity);
  const [lighter, darker] = [behindScanlines(one), behindScanlines(other)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

for (const theme of ['dark', 'light']) {
  const colours = themeColours(theme);
  const opacity = scanlineOpacity(theme);

  test(`text and focus outlines stand out under the scanlines in the ${theme} theme`, () => {
    for (const background of ['bg-primary', 'bg-secondary', 'bg-card']) {
      for (const text of ['text-primary', 'text-secondary', 'text-muted', 'green', 'accent']) {
        const ratio = contrast(colours[text], colours[background], opacity);
        assert.ok(ratio >= MINIMUM_TEXT_CONTRAST, `${text} on ${background}: ${ratio.toFixed(2)}`);
      }
      assert.ok(contrast(colours.green, colours[background], opacity) >= MINIMUM_OUTLINE_CONTRAST);
    }
    assert.ok(contrast(colours['on-green'], colours.green, opacity) >= MINIMUM_TEXT_CONTRAST);
  });
}

test('the served styles are the thurbox ones the pages use, then the ones of this site', () => {
  for (const used of ['.nav-brand', '.hero-headline-phrase', '.section-eyebrow', '.js-motion', '.plugin-strip__list']) {
    assert.ok(served.includes(used), used);
  }
  for (const unused of ['.card-icon', '.hud-bar', '.prompts', '.story', '.doom-overlay', '.code-block']) assert.ok(!served.includes(unused), unused);
  assert.ok(served.lastIndexOf('.lead') > served.lastIndexOf('.hero-cursor'));
});

test('no text waits for a font, and each font has its licence', async () => {
  const faces = served.match(/@font-face \{[^}]*\}/g);
  assert.equal(faces.length, 3);
  for (const face of faces) assert.match(face, /font-display: swap;/);
  for (const font of FONTS) {
    assert.ok(served.includes(`url('../assets/fonts/${font}-400.woff2')`));
    assert.match(await built.read(`assets/fonts/${font}-OFL.txt`), /SIL OPEN FONT LICENSE Version 1\.1/i);
  }
});

test('the rules that wait for a script or a click are served', () => {
  for (const awaited of ['.nav.scrolled', '.nav-links.open', '.is-revealed', '.back-to-top.visible', 'details[open]', '.film.is-away', '.visually-hidden']) {
    assert.ok(served.includes(awaited), awaited);
  }
});

test('the served styles load the three fonts and nothing else', () => {
  assert.doesNotMatch(served, /@import/);
  const loaded = [...served.matchAll(/url\(['"]?([^'")]*)['"]?\)/g)].map(([, url]) => url);
  assert.deepEqual(loaded.sort(), FONTS.map((font) => `../assets/fonts/${font}-400.woff2`).sort());
});

test('the thurbox files name the commit they come from and carry its licence', async () => {
  assert.match(await read('thurbox/SOURCE.txt'), /github\.com\/Thurbeen\/thurbox\/tree\/[0-9a-f]{40}\/website/);
  assert.match(await read('thurbox/LICENSE'), /MIT License/);
  assert.equal(await built.read('js/LICENSE.txt'), await read('thurbox/LICENSE'));
});

test('the vignette darkens the background and never the text', () => {
  assert.match(served, /body::before \{ z-index: -1; \}/);
});

test('the header covers the text under it when no script runs', () => {
  assert.match(served, /@media \(scripting: none\) \{\s*\.nav \{ background: var\(--bg-nav\); \}/);
});

test('the open menu scrolls when the window is too short for it', () => {
  assert.match(served, /\.nav-links\.open \{ max-height: calc\(100dvh - var\(--nav-height\)\); overflow-y: auto; \}/);
});

test('the menu is open on a phone that runs no script', () => {
  assert.match(served, /@media \(scripting: none\) and \(max-width: 639px\) \{\s*\.hamburger \{ display: none; \}/);
});

test('one control stops everything that moves by itself, without a script', async () => {
  const html = await built.read('index.html');
  assert.match(html, /<label class="motion"><input type="checkbox" id="pause-motion"> Pause animations<\/label>/);
  assert.ok(html.indexOf('id="pause-motion"') < html.indexOf('class="film'));
  assert.match(served, /:root:has\(#pause-motion:checked\) \*,[^{]*\{ animation-play-state: paused !important; \}/);
  assert.match(served, /@media \(prefers-reduced-motion: reduce\) \{\s*\.motion \{ display: none; \}/);
});

test('a page without the control has no endless motion, and no browser shows a control that does nothing', async () => {
  assert.doesNotMatch(await built.read('404.html'), /pause-motion|hero-cursor|terminal-header/);
  assert.match(served, /:root:not\(:has\(#pause-motion\)\) \.hero h1 \{ animation: none; \}/);
  assert.match(served, /@supports not selector\(:has\(\*\)\) \{\s*\.motion \{ display: none; \}/);
});

test('nothing in the page follows the scroll position frame by frame', () => {
  assert.doesNotMatch(served, /animation-timeline/);
});

test('a resting page redraws no video frame', () => {
  assert.match(served, /\.terminal-frame\.is-live:not\(:hover\)::after \{ animation-play-state: paused; \}/);
  assert.match(served, /\.terminal-frame:has\(video\) \.terminal-header::before \{ animation-timing-function: step-end; \}/);
});
