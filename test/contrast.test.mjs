import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const MINIMUM_TEXT_CONTRAST = 4.5;
const MINIMUM_OUTLINE_CONTRAST = 3;

const css = await readFile(new URL('../src/_includes/style.css', import.meta.url), 'utf8');

function themeColours(theme) {
  const block = css.match(new RegExp(`color-scheme:\\s*${theme};([^}]*)}`))?.[1] ?? '';
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map(([, name, hex]) => [name, hex]));
}

function luminance(hex) {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one, other) {
  const [lighter, darker] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

for (const theme of ['light', 'dark']) {
  test(`text and focus outlines stand out in the ${theme} theme`, () => {
    const colours = themeColours(theme);
    for (const background of ['bg', 'card']) {
      for (const text of ['text', 'muted', 'link', 'accent', 'green']) {
        const ratio = contrast(colours[text], colours[background]);
        assert.ok(ratio >= MINIMUM_TEXT_CONTRAST, `${text} on ${background}: ${ratio.toFixed(2)}`);
      }
      const outline = contrast(colours.focus, colours[background]);
      assert.ok(outline >= MINIMUM_OUTLINE_CONTRAST, `focus on ${background}: ${outline.toFixed(2)}`);
    }
  });
}

test('the emblem fills the column of a phone', () => {
  assert.match(css, /\.emblem \{[^}]*width: min\(100%, 30rem\); height: auto;/);
});

test('keyboard focus is outlined and brings the skip link on screen', () => {
  assert.match(css, /:focus-visible \{ outline: 3px solid var\(--focus\);/);
  assert.match(css, /\.skip:focus \{ left: 0; \}/);
});
