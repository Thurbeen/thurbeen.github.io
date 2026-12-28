import { readFileSync } from 'node:fs';

const source = (name) => readFileSync(new URL(`../src/logo/${name}`, import.meta.url), 'utf8');

const ink = '#1a080a';
const red = '#ff5c54';
const green = '#6eff6e';
const amber = '#ffb627';
const still = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';
const svg = (label, style, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${label}">\n<style>\n${style}\n${still}\n</style>\n${body}\n</svg>\n`;

const quarterTurnSeconds = 3;
const thurcastLoop = () => {
  const turntable = source('thurcast-mark-turntable.svg');
  const keyframes = ['t-left', 't-right', 't-away', 't-top'].map((name) => {
    const found = turntable.match(new RegExp(`@keyframes ${name}\\{.*?\\}\\}`, 's'));
    if (!found) throw new Error(`thurcast-mark-turntable.svg has no keyframes ${name}`);
    return found[0];
  });
  const body = turntable
    .slice(turntable.indexOf('</style>') + '</style>'.length, turntable.lastIndexOf('</svg>'))
    .replace(/<path data-a="pulse"[^>]*\/>/g, '')
    .replace(/ data-a="(fade|flash)" style="[^"]*"/g, '')
    .replace(/(data-a="turn-[a-z]+") style="[^"]*"/g, '$1')
    .trim();
  const turns = ['left', 'right', 'away', 'top']
    .map((face) => `[data-a=turn-${face}]{animation:t-${face} ${quarterTurnSeconds}s linear infinite}`)
    .join('\n');
  return svg('Thurcast logo mark', `[data-a=turn-top]{transform-origin:32px 15.13px}\n${turns}\n${keyframes.join('\n')}`, body);
};

const softBlink = '@keyframes blink{0%,50%{opacity:1}62%,88%{opacity:.15}100%{opacity:1}}';
const dispatchCycle = 7.5;
const mixCycle = 9;
const dispatch = `.run{opacity:0;stroke-dasharray:.3 1;animation:run ${dispatchCycle}s linear infinite}
.glow{fill-opacity:0;animation:glow ${dispatchCycle}s ease-in-out infinite}
@keyframes run{0%{stroke-dashoffset:.3;opacity:.9}9%{stroke-dashoffset:-1;opacity:.9}9.1%,100%{stroke-dashoffset:-1;opacity:0}}
@keyframes glow{0%,7%{fill-opacity:0}14%{fill-opacity:.7}32%,100%{fill-opacity:0}}`;
const turnOf = (index) => `style="animation-delay:${(index * dispatchCycle) / 3}s"`;

const thurboxNodes = [
  { x: 14, colour: green, route: 'M32 34 V40 H14 V44' },
  { x: 32, colour: amber, route: 'M32 34 V44' },
  { x: 50, colour: red, route: 'M32 34 V40 H50 V44' },
];
const thurboxLoop = (withDispatch) =>
  svg(
    'thurbox logo mark',
    `.cursor{animation:blink 1.6s ease-in-out infinite}\n${softBlink}${withDispatch ? `\n${dispatch}` : ''}`,
    `<rect x="6" y="7" width="52" height="27" rx="8" fill="${ink}"/>
<rect x="7.25" y="8.25" width="49.5" height="24.5" rx="6.75" fill="none" stroke="${red}" stroke-width="2.5"/>
<text x="13" y="28" font-family="'JetBrains Mono','DejaVu Sans Mono',monospace" font-size="15" font-weight="700" fill="${green}">$</text>
<rect class="cursor" x="31" y="20.5" width="12" height="5.5" rx="1" fill="${green}"/>
<path d="M32 34 V40M14 40 H50M14 40 V44M32 40 V44M50 40 V44" stroke="${red}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
${
  withDispatch
    ? thurboxNodes
        .map(
          (node, i) =>
            `<path class="run" ${turnOf(i)} pathLength="1" d="${node.route}" fill="none" stroke="${node.colour}" stroke-width="3" stroke-linecap="round"/>`,
        )
        .join('\n')
    : ''
}
${thurboxNodes
  .map(
    (node, i) =>
      `<circle cx="${node.x}" cy="50" r="5" fill="${ink}" stroke="${node.colour}" stroke-width="2.2"/>${
        withDispatch ? `<circle class="glow" ${turnOf(i)} cx="${node.x}" cy="50" r="3.9" fill="${node.colour}"/>` : ''
      }`,
  )
  .join('\n')}`,
  );

const vegaLoop = (form) => {
  const mark = source('vega-mark.svg');
  const body = mark.slice(mark.indexOf('>', mark.indexOf('<svg')) + 1, mark.lastIndexOf('</svg>')).trim();
  const star = body.match(/<path[^>]*d="M22 8[^"]*"[^>]*\/>/);
  const lines = [...body.matchAll(/d="(M[\d.]+ [\d.]+L[\d.]+ [\d.]+)"/g)].map((match) => match[1]);
  const diamonds = [...body.matchAll(/<path[^>]*d="(M[\d.]+ [\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+Z)"[^>]*stroke="(#[0-9a-f]{6})"[^>]*\/>/g)];
  if (!star || lines.length !== 3 || diamonds.length !== 3) throw new Error('vega-mark.svg is not shaped as expected');
  if (form === 'twinkle') {
    return svg(
      'VEGA logo mark',
      '.star{transform-box:fill-box;transform-origin:center;animation:twinkle 4s ease-in-out infinite}\n@keyframes twinkle{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.82);opacity:.7}}',
      body.replace(star[0], star[0].replace('<path', '<path class="star"')),
    );
  }
  const colours = diamonds.map((diamond) => diamond[2]);
  if (form === 'mix') {
    const after = (index) => `style="animation-delay:${index * 0.3}s"`;
    return svg(
      'VEGA logo mark',
      `.star{transform-box:fill-box;transform-origin:center;animation:star ${mixCycle}s ease-in-out infinite}
.run{opacity:0;stroke-dasharray:.3 1;animation:send ${mixCycle}s linear infinite}
.glow{fill-opacity:0;animation:answer ${mixCycle}s ease-in-out infinite}
@keyframes star{0%,88%,100%{transform:scale(1);opacity:1}7%{transform:scale(1.12);opacity:1}45%{transform:scale(.82);opacity:.7}}
@keyframes send{0%,7%{stroke-dashoffset:.3;opacity:0}7.1%{stroke-dashoffset:.3;opacity:.9}15%{stroke-dashoffset:-1;opacity:.9}15.1%,100%{stroke-dashoffset:-1;opacity:0}}
@keyframes answer{0%,14%{fill-opacity:0}20%{fill-opacity:.7}42%,100%{fill-opacity:0}}`,
      `${body.replace(star[0], star[0].replace('<path', '<path class="star"'))}\n${lines
        .map((d, i) => `<path class="run" ${after(i)} pathLength="1" d="${d}" fill="none" stroke="${colours[i]}" stroke-width="3" stroke-linecap="round"/>`)
        .join('\n')}\n${diamonds.map((diamond, i) => `<path class="glow" ${after(i)} d="${diamond[1]}" fill="${diamond[2]}"/>`).join('\n')}`,
    );
  }
  const runs = lines
    .map((d, i) => `<path class="run" ${turnOf(i)} pathLength="1" d="${d}" fill="none" stroke="${colours[i]}" stroke-width="3" stroke-linecap="round"/>`)
    .join('\n');
  const glows = diamonds
    .map((diamond, i) => `<path class="glow" ${turnOf(i)} d="${diamond[1]}" fill="${diamond[2]}"/>`)
    .join('\n');
  return svg('VEGA logo mark', dispatch, `${body}\n${runs}\n${glows}`);
};

export const drawLoops = () => ({
  'thurcast-mark-loop.svg': thurcastLoop(),
  'thurbox-mark-loop-cursor.svg': thurboxLoop(false),
  'thurbox-mark-loop-dispatch.svg': thurboxLoop(true),
  'vega-mark-loop-twinkle.svg': vegaLoop('twinkle'),
  'vega-mark-loop-dispatch.svg': vegaLoop('dispatch'),
  'vega-mark-loop-mix.svg': vegaLoop('mix'),
});
