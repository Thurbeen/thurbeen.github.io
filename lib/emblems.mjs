import { readFileSync } from 'node:fs';

const primitives = readFileSync(new URL('emblem-animation.css', import.meta.url), 'utf8').trim();

const ink = '#1a080a';
const red = '#ff5c54';
const green = '#6eff6e';
const amber = '#ffb627';
const mono = `font-family="'JetBrains Mono','DejaVu Sans Mono',monospace"`;
const nodes = [
  { id: 'box1', x: 14, colour: green, route: 'M32 34 V40 H14 V44' },
  { id: 'box2', x: 32, colour: amber, route: 'M32 34 V44' },
  { id: 'box3', x: 50, colour: red, route: 'M32 34 V40 H50 V44' },
];
const marks = {
  thurbeen: { prompt: ['~', '/'], cursorX: 35, node: (x) => `x="${x - 5}" y="45" width="10" height="10" rx="2.5"`, nodeTag: 'rect' },
  thurbox: { prompt: ['$'], cursorX: 31, node: (x) => `cx="${x}" cy="50" r="5"`, nodeTag: 'circle' },
};
const letters = [...'thurbeen'];

const steps = (first, gap, ids, rest) => Object.fromEntries(ids.map((id, i) => [id, { ...rest, at: first + gap * i }]));
const letterIds = letters.map((_, i) => `l${i}`);

const bootMark = {
  home: { a: 'draw', at: 0.1, for: 0.6 },
  p0: { a: 'type', at: 0.75 },
  p1: { a: 'type', at: 0.9 },
  prompt: { a: 'type', at: 1.05 },
  promptBlink: { a: 'blink', at: 1.05, for: 0.3, times: 2 },
  trunk: { a: 'draw', at: 1.6, for: 0.12 },
  left: { a: 'draw', at: 1.72, for: 0.2 },
  right: { a: 'draw', at: 1.72, for: 0.2 },
  drop1: { a: 'draw', at: 1.92, for: 0.1 },
  drop2: { a: 'draw', at: 1.72, for: 0.1 },
  drop3: { a: 'draw', at: 1.92, for: 0.1 },
  box1: { a: 'pop', at: 2.0, for: 0.35 },
  box2: { a: 'pop', at: 1.82, for: 0.35 },
  box3: { a: 'pop', at: 2.18, for: 0.35 },
};

const ideas = {
  boot: {
    ...bootMark,
    ...steps(0.9, 0.11, letterIds, { a: 'type' }),
    cursor: { a: 'type', at: 1.8 },
    cursorBlink: { a: 'blink', at: 1.8, for: 0.45, times: 3 },
  },
  dispatch: {
    all: { a: 'fade', at: 0, for: 0.35 },
    promptBlink: { a: 'blink', at: 0.4, for: 0.3, times: 2 },
    pulse1: { a: 'pulse', at: 1.0, for: 0.55 },
    pulse2: { a: 'pulse', at: 1.5, for: 0.4 },
    pulse3: { a: 'pulse', at: 1.95, for: 0.55 },
    box1: { a: 'flash', at: 1.5, for: 0.6 },
    box2: { a: 'flash', at: 1.85, for: 0.6 },
    box3: { a: 'flash', at: 2.45, for: 0.6 },
    cursorBlink: { a: 'blink', at: 2.9, for: 0.45, times: 2 },
  },
  drop: {
    homeGroup: { a: 'drop', at: 0.05, for: 0.6 },
    trunk: { a: 'draw', at: 0.6, for: 0.1 },
    left: { a: 'draw', at: 0.7, for: 0.15 },
    right: { a: 'draw', at: 0.7, for: 0.15 },
    drop1: { a: 'draw', at: 0.85, for: 0.08 },
    drop2: { a: 'draw', at: 0.7, for: 0.08 },
    drop3: { a: 'draw', at: 0.85, for: 0.08 },
    box1: { a: 'drop', at: 0.9, for: 0.55 },
    box2: { a: 'drop', at: 1.05, for: 0.55 },
    box3: { a: 'drop', at: 1.2, for: 0.55 },
    word: { a: 'slide', at: 0.5, for: 0.5 },
    cursor: { a: 'pop', at: 1.6, for: 0.35 },
  },
};

const hooks = (idea) => (id, extra = '') => {
  const step = idea[id];
  if (!step) return '';
  const vars = [`--at:${step.at}s`, step.for && `--for:${step.for}s`, step.times && `--times:${step.times}`, extra]
    .filter(Boolean)
    .join(';');
  return ` data-a="${step.a}" style="${vars}"`;
};

const markParts = (idea, shape) => {
  const hook = hooks(idea);
  const line = (id, d) => `<path${hook(id)} pathLength="1" d="${d}"/>`;
  return `<g${hook('homeGroup')}>
<rect x="6" y="7" width="52" height="27" rx="8" fill="${ink}"/>
<rect${hook('home')} pathLength="1" x="7.25" y="8.25" width="49.5" height="24.5" rx="6.75" fill="none" stroke="${red}" stroke-width="2.5"/>
<text x="13" y="28" ${mono} font-size="15" font-weight="700" fill="${green}">${shape.prompt.map((char, i) => `<tspan${hook(`p${i}`)}>${char}</tspan>`).join('')}</text>
<g${hook('prompt')}><rect${hook('promptBlink')} x="${shape.cursorX}" y="20.5" width="12" height="5.5" rx="1" fill="${green}"/></g>
</g>
<g stroke="${red}" stroke-width="1.8" fill="none" stroke-linecap="round">
${line('trunk', 'M32 34 V40')}
${line('left', 'M32 40 H14')}
${line('right', 'M32 40 H50')}
${line('drop1', 'M14 40 V44')}
${line('drop2', 'M32 40 V44')}
${line('drop3', 'M50 40 V44')}
</g>
${nodes
  .map((node, i) =>
    idea[`pulse${i + 1}`]
      ? `<path${hook(`pulse${i + 1}`)} pathLength="1" d="${node.route}" fill="none" stroke="${node.colour}" stroke-width="3" stroke-linecap="round"/>`
      : '',
  )
  .join('')}
${nodes
  .map(
    (node) =>
      `<${shape.nodeTag}${hook(node.id, `--glow:${node.colour}`)} ${shape.node(node.x)} fill="${ink}" stroke="${node.colour}" stroke-width="2.2"/>`,
  )
  .join('\n')}`;
};

const style = `<style>\n${primitives}\n</style>`;

const emblem = (idea) => {
  const hook = hooks(idea);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -4 286 70" role="img" aria-label="thurbeen">
${style}
<rect x="-8" y="-4" width="286" height="70" rx="14" fill="${ink}"/>
<g${hook('all')}>
${markParts(idea, marks.thurbeen)}
<g${hook('word')}>
<text x="76" y="44" ${mono} font-size="34" font-weight="700" letter-spacing="-1">${letters
    .map((letter, i) => `<tspan${hook(`l${i}`)} fill="${i < 4 ? '#f5e6e0' : red}">${letter}</tspan>`)
    .join('')}</text>
</g>
<g${hook('cursor')}><rect${hook('cursorBlink')} x="253" y="22" width="11" height="26" rx="1.5" fill="${green}"/></g>
</g>
</svg>
`;
};

const thurbeenMark = (idea) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="thurbeen logo mark">
${style}
<rect width="64" height="64" rx="14" fill="${ink}"/>
<g transform="translate(0 1)">
${markParts(idea, marks.thurbeen)}
</g>
</svg>
`;

const thurboxMark = (idea) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="thurbox logo mark">
${style}
${markParts(idea, marks.thurbox)}
</svg>
`;

export const drawEmblems = () =>
  Object.fromEntries(Object.entries(ideas).map(([name, idea]) => [name, emblem(idea)]));

export const drawMarks = () => ({
  'thurbeen-mark-boot.svg': thurbeenMark(bootMark),
  'thurbox-mark-boot.svg': thurboxMark(bootMark),
});
