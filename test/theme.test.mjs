import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { buildSite } from './support/build-site.mjs';

const MINIMUM_TEXT_CONTRAST = 4.5;
const MINIMUM_OUTLINE_CONTRAST = 3;
const SCANLINE_SHARE = 1 / 3;
const FONTS = ['inter', 'jetbrains-mono', 'press-start-2p'];
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8');

const css = await read('thurbox/css/variables.css');
const own = await read('site.css');
let built;
before(async () => {
  built = await buildSite();
});
after(() => built?.remove());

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

test('the served styles are the thurbox ones the pages use, then the ones of this site', async () => {
  const served = await built.read('css/site.css');
  for (const used of ['.nav-brand', '.hero-headline-phrase', '.section-eyebrow', '.js-motion', '.plugin-strip__list', '.nav.scrolled']) {
    assert.ok(served.includes(used), used);
  }
  for (const unused of ['.card-icon', '.hud-bar', '.prompts', '.story', '.doom-overlay', '.code-block']) assert.ok(!served.includes(unused), unused);
  assert.ok(served.lastIndexOf('.lead') > served.lastIndexOf('.hero-cursor'));
});

test('no text waits for a font, and each font has its licence', async () => {
  const served = await built.read('css/site.css');
  const faces = served.match(/@font-face \{[^}]*\}/g);
  assert.equal(faces.length, 3);
  for (const face of faces) assert.match(face, /font-display: swap;/);
  for (const font of FONTS) {
    assert.ok(served.includes(`url('../assets/fonts/${font}-400.woff2')`));
    assert.match(await built.read(`assets/fonts/${font}-OFL.txt`), /SIL OPEN FONT LICENSE Version 1\.1/i);
  }
});

test('the thurbox files name the commit they come from and carry its licence', async () => {
  assert.match(await read('thurbox/SOURCE.txt'), /github\.com\/Thurbeen\/thurbox\/tree\/[0-9a-f]{40}\/website/);
  assert.match(await read('thurbox/LICENSE'), /MIT License/);
});

test('the vignette darkens the background and never the text', () => {
  assert.match(own, /body::before \{ z-index: -1; \}/);
});

test('the menu is open on a phone that runs no script', () => {
  assert.match(own, /@media \(scripting: none\) and \(max-width: 639px\) \{\s*\.hamburger \{ display: none; \}/);
});

test('a logo rests only out of view, and only where the browser can tell', () => {
  assert.match(
    own,
    /@supports \(animation-timeline: view\(\)\) \{\s*\.lead h3 \{ animation: in-view linear; animation-timeline: view\(0px\); \}\s*@container not style\(--in-view: yes\) \{\s*\.mark\[style\] \{ content: var\(--still\); \}/,
  );
});

test('a resting page redraws no video frame', async () => {
  const styles = await readFile(new URL('../src/site.css', import.meta.url), 'utf8');
  assert.match(styles, /\.terminal-frame\.is-live:not\(:hover\)::after \{ animation-play-state: paused; \}/);
  assert.match(styles, /\.terminal-frame:has\(video\) \.terminal-header::before \{ animation-timing-function: step-end; \}/);
});
