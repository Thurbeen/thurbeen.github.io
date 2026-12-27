import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { test } from 'node:test';

const MINIMUM_TEXT_CONTRAST = 4.5;
const MINIMUM_OUTLINE_CONTRAST = 3;
const SCANLINE_SHARE = 1 / 3;
const FONTS = { Inter: 'inter', 'JetBrains Mono': 'jetbrains-mono', 'Press Start 2P': 'press-start-2p' };

const THURBOX_COLOURS = {
  dark: {
    'bg-primary': '#15120f',
    'bg-card': '#1e1a16',
    'text-primary': '#e0e0e0',
    'text-secondary': '#a0a0a0',
    'text-muted': '#948a7d',
    green: '#6eff6e',
    accent: '#ff5c54',
    'on-green': '#0a2e0a',
  },
  light: {
    'bg-primary': '#f6f1ea',
    'bg-card': '#fffcf7',
    'text-primary': '#1d1915',
    'text-secondary': '#463e36',
    'text-muted': '#6a5f53',
    green: '#19701d',
    accent: '#c41a10',
    'on-green': '#ffffff',
  },
};

const css = await readFile(new URL('../src/_includes/style.css', import.meta.url), 'utf8');

const themeBlock = (theme) => css.match(new RegExp(`color-scheme:\\s*${theme};([^}]*)}`))[1];

function themeColours(theme) {
  return Object.fromEntries([...themeBlock(theme).matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex]));
}

function luminance(hex, brightness = 1) {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => (parseInt(hex.slice(start, start + 2), 16) / 255) * brightness)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const scanlineOpacity = (theme) => Number(themeBlock(theme).match(/--scanline: rgb\(0 0 0 \/ (\.\d+)\);/)[1]);

function contrast(one, other, opacity) {
  const behindScanlines = (hex) => (1 - SCANLINE_SHARE) * luminance(hex) + SCANLINE_SHARE * luminance(hex, 1 - opacity);
  const [lighter, darker] = [behindScanlines(one), behindScanlines(other)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

for (const [theme, expected] of Object.entries(THURBOX_COLOURS)) {
  const colours = themeColours(theme);
  const opacity = scanlineOpacity(theme);

  test(`the ${theme} theme has the colours of the thurbox site`, () => {
    assert.partialDeepStrictEqual(colours, expected);
  });

  test(`text and focus outlines stand out under the scanlines in the ${theme} theme`, () => {
    for (const background of ['bg-primary', 'bg-card']) {
      for (const text of ['text-primary', 'text-secondary', 'text-muted', 'green', 'accent']) {
        const ratio = contrast(colours[text], colours[background], opacity);
        assert.ok(ratio >= MINIMUM_TEXT_CONTRAST, `${text} on ${background}: ${ratio.toFixed(2)}`);
      }
      assert.ok(contrast(colours.green, colours[background], opacity) >= MINIMUM_OUTLINE_CONTRAST);
    }
    assert.ok(contrast(colours['on-green'], colours.green, opacity) >= MINIMUM_TEXT_CONTRAST);
  });
}

test('headings are in Press Start 2P, and no text waits for a font', () => {
  assert.match(css, /h1, h2 \{[^}]*font-family: var\(--font-display\)/);
  assert.match(css, /--font-display: "Press Start 2P", "JetBrains Mono", monospace;/);
  const faces = css.match(/@font-face \{[^}]*\}/g);
  assert.equal(faces.length, 3);
  for (const face of faces) assert.match(face, /font-display: swap;/);
});

for (const [family, file] of Object.entries(FONTS)) {
  test(`${family} is served from the site with its licence`, async () => {
    assert.match(css, new RegExp(`font-family: "?${family}"?;[^}]*src: url\\("/fonts/${file}\\.woff2"\\)`));
    await access(new URL(`../src/fonts/${file}.woff2`, import.meta.url));
    const licence = await readFile(new URL(`../src/fonts/${file}-OFL.txt`, import.meta.url), 'utf8');
    assert.match(licence, /SIL OPEN FONT LICENSE Version 1\.1/i);
  });
}

test('the vignette darkens the background and never the text', () => {
  assert.match(css, /body::before \{ z-index: -1; background: var\(--vignette\); \}/);
});

test('nothing animates on the page itself', () => {
  const inViewFlag = '@keyframes in-view { 0%, 100% { --in-view: yes; } }';
  const flagOnLeads = '.lead h3 { animation: in-view linear;';
  assert.ok(css.includes(inViewFlag) && css.includes(flagOnLeads));
  assert.doesNotMatch(css.replace(inViewFlag, '').replace(flagOnLeads, ''), /@keyframes|animation:/);
});

test('a logo swaps in view over its still form, and not under reduced motion', () => {
  assert.match(
    css,
    /@media \(prefers-reduced-motion: no-preference\) \{\s*@container style\(--in-view: yes\) \{\s*\.mark\[style\] \{ background: var\(--logo\) center \/ contain; content: var\(--logo-in-view\); \}/,
  );
});

test('the emblem fills the column of a phone', () => {
  assert.match(css, /\.emblem \{[^}]*width: min\(100%, 30rem\);[^}]*height: auto;/);
});

test('keyboard focus is outlined and brings the skip link on screen', () => {
  assert.match(css, /:focus-visible \{ outline: 3px solid var\(--green\);/);
  assert.match(css, /\.skip:focus \{ left: 0; \}/);
});
