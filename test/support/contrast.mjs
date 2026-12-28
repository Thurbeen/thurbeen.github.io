import { readFile } from 'node:fs/promises';

const SCANLINE_SHARE = 1 / 3;
const css = await readFile(new URL('../../src/thurbox/css/variables.css', import.meta.url), 'utf8');

const themeBlock = (theme) => css.match(new RegExp(`:root \\{([^}]*)color-scheme:\\s*${theme};`))[1];

export function themeColours(theme) {
  return Object.fromEntries([...themeBlock(theme).matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,6});/g)].map(([, name, hex]) => [name, hex.length === 4 ? hex.replace(/\w/g, '$&$&') : hex]));
}

function luminance(hex, brightness = 1) {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => (parseInt(hex.slice(start, start + 2), 16) / 255) * brightness)
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export const scanlineOpacity = (theme) => Number(themeBlock(theme).match(/--scanline: rgb\(0, 0, 0, (0\.\d+)\);/)[1]);

export function contrast(one, other, opacity) {
  const behindScanlines = (hex) => (1 - SCANLINE_SHARE) * luminance(hex) + SCANLINE_SHARE * luminance(hex, 1 - opacity);
  const [lighter, darker] = [behindScanlines(one), behindScanlines(other)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}
