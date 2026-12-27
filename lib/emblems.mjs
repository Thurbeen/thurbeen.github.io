import { readFileSync } from 'node:fs';

const primitives = readFileSync(new URL('emblem-animation.css', import.meta.url), 'utf8').trim();

const ink = '#1a080a';
const red = '#ff5c54';
const green = '#6eff6e';
const amber = '#ffb627';
const boxes = [
  { id: 'box1', x: 9, colour: green, route: 'M32 34 V40 H14 V44' },
  { id: 'box2', x: 27, colour: amber, route: 'M32 34 V44' },
  { id: 'box3', x: 45, colour: red, route: 'M32 34 V40 H50 V44' },
];
const letters = [...'thurbeen'];

const steps = (first, gap, ids, rest) => Object.fromEntries(ids.map((id, i) => [id, { ...rest, at: first + gap * i }]));
const letterIds = letters.map((_, i) => `l${i}`);

const ideas = {
  boot: {
    home: { a: 'draw', at: 0.1, for: 0.6 },
    tilde: { a: 'type', at: 0.75 },
    slash: { a: 'type', at: 0.9 },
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

const emblem = (idea) => {
  const hook = (id, extra = '') => {
    const step = idea[id];
    if (!step) return '';
    const vars = [`--at:${step.at}s`, step.for && `--for:${step.for}s`, step.times && `--times:${step.times}`, extra]
      .filter(Boolean)
      .join(';');
    return ` data-a="${step.a}" style="${vars}"`;
  };
  const line = (id, d) => `<path${hook(id)} pathLength="1" d="${d}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -4 286 70" role="img" aria-label="thurbeen">
<style>
${primitives}
</style>
<rect x="-8" y="-4" width="286" height="70" rx="14" fill="${ink}"/>
<g${hook('all')}>
<g${hook('homeGroup')}>
<rect${hook('home')} pathLength="1" x="7.25" y="8.25" width="49.5" height="24.5" rx="6.75" fill="none" stroke="${red}" stroke-width="2.5"/>
<text x="13" y="28" font-family="'JetBrains Mono','DejaVu Sans Mono',monospace" font-size="15" font-weight="700" fill="${green}"><tspan${hook('tilde')}>~</tspan><tspan${hook('slash')}>/</tspan></text>
<g${hook('prompt')}><rect${hook('promptBlink')} x="35" y="20.5" width="12" height="5.5" rx="1" fill="${green}"/></g>
</g>
<g stroke="${red}" stroke-width="1.8" fill="none" stroke-linecap="round">
${line('trunk', 'M32 34 V40')}
${line('left', 'M32 40 H14')}
${line('right', 'M32 40 H50')}
${line('drop1', 'M14 40 V44')}
${line('drop2', 'M32 40 V44')}
${line('drop3', 'M50 40 V44')}
</g>
${boxes
  .map((box, i) =>
    idea[`pulse${i + 1}`]
      ? `<path${hook(`pulse${i + 1}`)} pathLength="1" d="${box.route}" fill="none" stroke="${box.colour}" stroke-width="3" stroke-linecap="round"/>`
      : '',
  )
  .join('')}
${boxes
  .map(
    (box) =>
      `<rect${hook(box.id, `--glow:${box.colour}`)} x="${box.x}" y="45" width="10" height="10" rx="2.5" fill="${ink}" stroke="${box.colour}" stroke-width="2.2"/>`,
  )
  .join('\n')}
<g${hook('word')}>
<text x="76" y="44" font-family="'JetBrains Mono','DejaVu Sans Mono',monospace" font-size="34" font-weight="700" letter-spacing="-1">${letters
    .map((letter, i) => `<tspan${hook(`l${i}`)} fill="${i < 4 ? '#f5e6e0' : red}">${letter}</tspan>`)
    .join('')}</text>
</g>
<g${hook('cursor')}><rect${hook('cursorBlink')} x="253" y="22" width="11" height="26" rx="1.5" fill="${green}"/></g>
</g>
</svg>
`;
};

export const drawEmblems = () =>
  Object.fromEntries(Object.entries(ideas).map(([name, idea]) => [name, emblem(idea)]));
