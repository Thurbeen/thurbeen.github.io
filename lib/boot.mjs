import { readFileSync } from 'node:fs';

const primitives = readFileSync(new URL('boot-animation.css', import.meta.url), 'utf8').trim();

const ink = '#1a080a';
const red = '#ff5c54';
const green = '#6eff6e';
const amber = '#ffb627';
const nodes = [
  { id: 'box1', x: 14, colour: green },
  { id: 'box2', x: 32, colour: amber },
  { id: 'box3', x: 50, colour: red },
];

const steps = {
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

const hook = (id) => {
  const step = steps[id];
  const vars = [`--at:${step.at}s`, step.for && `--for:${step.for}s`, step.times && `--times:${step.times}`].filter(Boolean).join(';');
  return ` data-a="${step.a}" style="${vars}"`;
};
const line = (id, d) => `<path${hook(id)} pathLength="1" d="${d}"/>`;

export const drawBoot = () => ({
  'thurbeen-mark-boot.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="thurbeen logo mark">
<style>
${primitives}
</style>
<rect width="64" height="64" rx="14" fill="${ink}"/>
<g transform="translate(0 1)">
<rect${hook('home')} pathLength="1" x="7.25" y="8.25" width="49.5" height="24.5" rx="6.75" fill="none" stroke="${red}" stroke-width="2.5"/>
<text x="13" y="28" font-family="'JetBrains Mono','DejaVu Sans Mono',monospace" font-size="15" font-weight="700" fill="${green}"><tspan${hook('p0')}>~</tspan><tspan${hook('p1')}>/</tspan></text>
<g${hook('prompt')}><rect${hook('promptBlink')} x="35" y="20.5" width="12" height="5.5" rx="1" fill="${green}"/></g>
<g stroke="${red}" stroke-width="1.8" fill="none" stroke-linecap="round">
${line('trunk', 'M32 34 V40')}
${line('left', 'M32 40 H14')}
${line('right', 'M32 40 H50')}
${line('drop1', 'M14 40 V44')}
${line('drop2', 'M32 40 V44')}
${line('drop3', 'M50 40 V44')}
</g>
${nodes
  .map(
    ({ id, x, colour }) =>
      `<rect${hook(id)} x="${x - 5}" y="45" width="10" height="10" rx="2.5" fill="${ink}" stroke="${colour}" stroke-width="2.2"/>`,
  )
  .join('\n')}
</g>
</svg>
`,
});
