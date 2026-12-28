import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const drawingOf = (svg) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')).trim();

export const INK = '#1a080a';
export const FREE_COLOURS = {
  line: { dark: '#ff5c54', light: '#c41a10' },
  star: { dark: '#6eff6e', light: '#19701d' },
  done: { dark: '#6eff6e', light: '#19701d' },
  working: { dark: '#ffb627', light: '#8a5a00' },
  blocked: { dark: '#ff5c54', light: '#c41a10' },
};

const paintOf = (part) => (part === 'star' ? 'fill' : 'stroke');
export const freePaint = (part) => `class="${part}" ${paintOf(part)}="${FREE_COLOURS[part].light}"`;
export const themeStyle = (drawing) => {
  const rules = Object.entries(FREE_COLOURS)
    .filter(([part]) => drawing.includes(`class="${part}"`))
    .map(([part, { dark }]) => `.${part}{${paintOf(part)}:${dark}}`);
  return `<style>@media (prefers-color-scheme:dark){${rules.join('')}}</style>`;
};

function replace(text, part, replacement) {
  if (!text.includes(part)) throw new Error(`the mark has no ${part}`);
  return text.replace(part, replacement).trim();
}

const PRODUCT_PLATE = `<rect x=".75" y=".75" width="62.5" height="62.5" rx="13.25" fill="${INK}" stroke="#f5e6e0" stroke-opacity=".16" stroke-width="1.5"/>`;
const freeLines = (drawing, width) => replace(drawing, `stroke="#ff5c54" stroke-width="${width}" fill="none" stroke-linecap`, `${freePaint('line')} stroke-width="${width}" fill="none" stroke-linecap`);

function thurbeen() {
  const plated = drawingOf(read('mark.svg'));
  const free = replace(plated, `<rect width="64" height="64" rx="14" fill="${INK}"/>`, '');
  return freeLines(replace(free, '<g transform="translate(0 1)">', '<g>'), 1.8);
}

function thurcast() {
  const free = replace(drawingOf(read('logo/thurcast-mark.svg')), PRODUCT_PLATE, '');
  return freeLines(replace(free, 'rx="8" fill="none"', `rx="8" fill="${INK}"`), 2.2);
}

function vega() {
  const free = freeLines(replace(drawingOf(read('logo/vega-mark.svg')), PRODUCT_PLATE, ''), 1.8);
  return replace(free, 'fill="#6eff6e"', freePaint('star'));
}

export const drawMarks = () => ({
  thurbeen: thurbeen(),
  thurbox: freeLines(drawingOf(read('logo/thurbox-mark.svg')), 1.8),
  thurcast: thurcast(),
  vega: vega(),
});

export function drawStill() {
  const drawing = drawMarks().thurbeen;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="thurbeen logo mark">
${themeStyle(drawing)}
${drawing}
</svg>
`;
}
