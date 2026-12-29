import { readFileSync } from 'node:fs';

const glyphs = JSON.parse(readFileSync(new URL('glyphs.json', import.meta.url), 'utf8'));

export const INK = '#1a080a';
export const RED = '#ff5c54';
export const GREEN = '#6eff6e';
export const AMBER = '#ffb627';
export const GROUNDS = {
  dark: { line: RED, text: '#f5e6e0', own: RED, free: GREEN },
  light: { line: '#c41a10', text: INK, own: '#c41a10', free: '#19701d' },
};
export const LOOP_SECONDS = 6;
const STATES = [GREEN, AMBER, RED];
const NODE_X = [14, 32, 50];

const HEAD = `<rect x="6" y="7" width="52" height="27" rx="8" fill="${INK}"/><rect x="7.25" y="8.25" width="49.5" height="24.5" rx="6.75" fill="none" stroke="${RED}" stroke-width="2.5"/>`;
const TREE = 'M32 34V40M14 40H50M14 40V44M32 40V44M50 40V44';
const FAN = 'M32 34L14 44M32 34V44M32 34L50 44';
const lines = (d, colour) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="1.8" stroke-linecap="round"/>`;
const letters = (key, colour) => `<path d="${glyphs[key].d.join('')}" fill="${colour}"/>`;
const cursor = (x) => `<rect class="blink" x="${x}" y="20.5" width="12" height="5.5" rx="1" fill="${GREEN}"/>`;

const NODE_SHAPES = {
  square: (x) => `<rect x="${x - 5}" y="45" width="10" height="10" rx="2.5"`,
  circle: (x) => `<circle cx="${x}" cy="50" r="5"`,
  diamond: (x) => `<path d="M${x} 44.2L${x + 5.8} 50L${x} 55.8L${x - 5.8} 50Z" stroke-linejoin="round"`,
  slab: (x) => `<rect x="${x - 6}" y="46" width="12" height="8" rx="4"`,
};
const nodes = (shape) =>
  NODE_X.map(
    (x, i) =>
      `${NODE_SHAPES[shape](x)} fill="${INK}" stroke="${STATES[i]}" stroke-width="2.2"/>${NODE_SHAPES[shape](x)} class="lit lit${i + 1}" fill="${STATES[i]}" stroke="${STATES[i]}" stroke-width="2.2"/>`,
  ).join('');

const star = (cx, cy, tall, wide, waist) =>
  `M${cx} ${cy - tall}L${cx + waist} ${cy - waist}L${cx + wide} ${cy}L${cx + waist} ${cy + waist}L${cx} ${cy + tall}L${cx - waist} ${cy + waist}L${cx - wide} ${cy}L${cx - waist} ${cy - waist}Z`;

const round = (n) => Number(n.toFixed(2));
const hex = (n) => Math.round(n).toString(16).padStart(2, '0');
const mix = (a, b, t) => `#${[1, 3, 5].map((at) => hex(parseInt(a.slice(at, at + 2), 16) * (1 - t) + parseInt(b.slice(at, at + 2), 16) * t)).join('')}`;

function cube(turnDegrees) {
  const radius = 8.4;
  const squash = 0.57;
  const edge = 9.2;
  const top = 15.6;
  const corner = (k) => {
    const angle = ((turnDegrees + 90 * k) * Math.PI) / 180;
    return [round(32 + radius * Math.cos(angle)), round(top + radius * squash * Math.sin(angle))];
  };
  const corners = [0, 1, 2, 3].map(corner);
  const point = ([x, y]) => `${x} ${y}`;
  const lid = `<path d="M${corners.map(point).join('L')}Z" fill="${GREEN}"/>`;
  const sides = corners
    .map((from, k) => {
      const to = corners[(k + 1) % 4];
      const facing = (turnDegrees + 90 * k + 45) % 360;
      if (facing <= 0 || facing >= 180) return '';
      const shade = mix('#23862f', '#3cc84a', Math.min(1, Math.max(0, (facing - 45) / 90)));
      return `<path d="M${point(from)}L${point(to)}V${round(to[1] + edge)}L${from[0]} ${round(from[1] + edge)}Z" fill="${shade}"/>`;
    })
    .join('');
  return lid + sides;
}
const CUBE_TURNS = [15, 30, 45, 60, 75];
const turningCube = () => `<g class="turn0">${cube(0)}</g>${CUBE_TURNS.map((turn, i) => `<g class="turn turn${i + 1}">${cube(turn)}</g>`).join('')}`;

const bar = (y, width, i) => `<rect class="settle settle${i}" x="${32 - width / 2}" y="${y}" width="${width}" height="4" rx="2" fill="${GREEN}"/>`;
const stage = (x, done) => `<circle cx="${x}" cy="20.5" r="3.4" fill="${done ? GREEN : INK}" stroke="${GREEN}" stroke-width="1.8"/>`;
const CARDS = `<path class="card card2" d="M18 7.25H50A6.75 6.75 0 0 1 56.75 14V24" fill="none" stroke="${RED}" stroke-width="2.5" stroke-linecap="round" transform="translate(0 0)"/><path class="card card1" d="M14.5 10.75H46.5A6.75 6.75 0 0 1 53.25 17.5V27.5" fill="none" stroke="${RED}" stroke-width="2.5" stroke-linecap="round"/><rect x="6" y="13" width="45" height="21" rx="7" fill="${INK}"/><rect x="7.25" y="14.25" width="42.5" height="18.5" rx="5.75" fill="none" stroke="${RED}" stroke-width="2.5"/>`;

const VEGA_SCALE = 0.902;
const fit = ([x, y]) => [round(32 + (x - 34.8) * VEGA_SCALE), round(31 + (y - 33) * VEGA_SCALE)];
const VEGA_STAR = [[22, 8], [24.6, 20.4], [32, 23], [24.6, 25.6], [22, 38], [19.4, 25.6], [12, 23], [19.4, 20.4]];
const VEGA_RAYS = [[[30.44, 19.87], [42.44, 15.43]], [[29.76, 27.55], [44.96, 36.46]], [[23.69, 39.92], [24.3, 46.03]]];
const VEGA_WORKERS = [[49, 13], [51, 40], [25, 53]];
const ray = ([from, to]) => `M${fit(from).join(' ')}L${fit(to).join(' ')}`;
const worker = (centre, i) => {
  const [x, y] = fit(centre);
  const half = round(5.5 * VEGA_SCALE);
  const shape = `<path d="M${x} ${round(y - half)}L${round(x + half)} ${y}L${x} ${round(y + half)}L${round(x - half)} ${y}Z" stroke-linejoin="round"`;
  return `${shape} fill="${INK}" stroke="${STATES[i]}" stroke-width="2.2"/>${shape} class="lit lit${i + 1}" fill="${STATES[i]}" stroke="${STATES[i]}" stroke-width="2.2"/>`;
};

export const MARKS = {
  thurbeen: { name: 'thurbeen', own: 4, label: 'thurbeen', draw: (g) => `${HEAD}${letters('home', GREEN)}${cursor(35)}${lines(TREE, g.line)}${nodes('square')}` },
  thurbox: { name: 'thurbox', own: 4, label: 'thurbox', draw: (g) => `${HEAD}${letters('shell', GREEN)}${cursor(31)}${lines(TREE, g.line)}${nodes('circle')}` },
  thurcast: { name: 'thurcast', own: 4, label: 'thurcast', draw: (g) => `${HEAD}${turningCube()}${lines(TREE, g.line)}${nodes('square')}` },
  vega: { name: 'vega', own: 0, label: 'vega', draw: (g) => `${lines(VEGA_RAYS.map(ray).join(''), g.line)}${VEGA_RAYS.map((points, i) => `<path class="pulse pulse${i + 1}" pathLength="1" d="${ray(points)}" fill="none" stroke="${STATES[i]}" stroke-width="3" stroke-linecap="round"/>`).join('')}<path class="twinkle" d="M${VEGA_STAR.map((point) => fit(point).join(' ')).join('L')}Z" fill="${g.free}"/>${VEGA_WORKERS.map(worker).join('')}` },
  thurstack: { name: 'thurstack', own: 4, label: 'thurstack', draw: (g) => `${CARDS}<path d="M14.5 19L21 23.5L14.5 28Z" fill="${GREEN}" stroke="${GREEN}" stroke-width="1.4" stroke-linejoin="round"/><rect class="blink" x="26" y="20.75" width="12" height="5.5" rx="1" fill="${GREEN}"/>${lines(TREE, g.line)}${nodes('slab')}` },
};

const percent = (seconds) => `${round((seconds / LOOP_SECONDS) * 100)}%`;
const window = (from, to) => `${percent(from - 0.001)}{opacity:0}${percent(from)}{opacity:1}${percent(to)}{opacity:0}`;
const loop = (name, timing = 'linear') => `animation:${name} ${LOOP_SECONDS}s ${timing} infinite`;
const turnFrame = 0.11;
const turnStart = 0.6;

export const MOTION = `<style>
.lit,.turn,.pulse{opacity:0}
.pulse{stroke-dasharray:.3 1}
@media (prefers-reduced-motion:no-preference){
.blink{${loop('blink', 'step-end')}}
.twinkle{transform-box:fill-box;transform-origin:center;${loop('twinkle', 'ease-in-out')}}
.lit1{${loop('lit1')}}.lit2{${loop('lit2')}}.lit3{${loop('lit3')}}
.step1{${loop('step1')}}.step2{${loop('step2')}}.step3{${loop('step3')}}
.settle1{${loop('settle1', 'ease-out')}}.settle2{${loop('settle2', 'ease-out')}}.settle3{${loop('settle3', 'ease-out')}}
.pulse1{${loop('pulse1', 'ease-in')}}.pulse2{${loop('pulse2', 'ease-in')}}.pulse3{${loop('pulse3', 'ease-in')}}
.card1{${loop('card1', 'ease-in-out')}}.card2{${loop('card2', 'ease-in-out')}}
.turn0{${loop('turn0', 'step-end')}}${CUBE_TURNS.map((_, i) => `.turn${i + 1}{${loop(`turn${i + 1}`, 'step-end')}}`).join('')}
}
@keyframes blink{${percent(0.5)}{opacity:0}${percent(0.8)}{opacity:1}${percent(1.1)}{opacity:0}${percent(1.4)}{opacity:1}}
@keyframes twinkle{0%,${percent(0.4)},${percent(1.6)}{transform:none;opacity:1}${percent(0.8)}{transform:scale(.62);opacity:.7}${percent(1.2)}{transform:scale(1.1);opacity:1}}
${[1, 2, 3].map((n) => `@keyframes lit${n}{0%,${percent(1.7 + n * 0.3)}{opacity:0}${percent(1.85 + n * 0.3)}{opacity:1}${percent(2.5 + n * 0.3)}{opacity:0}}`).join('\n')}
${[1, 2, 3].map((n) => `@keyframes step${n}{0%,${percent(0.1 + n * 0.3)}{opacity:0}${percent(0.25 + n * 0.3)}{opacity:1}${percent(0.9 + n * 0.3)}{opacity:0}}`).join('\n')}
${[1, 2, 3].map((n) => `@keyframes settle${n}{0%,${percent(0.2 + n * 0.25)},${percent(0.9 + n * 0.25)}{transform:none}${percent(0.45 + n * 0.25)}{transform:translateY(-2.2px)}}`).join('\n')}
${[1, 2].map((n) => `@keyframes card${n}{0%,${percent(0.1 + n * 0.3)},${percent(1 + n * 0.3)}{transform:none}${percent(0.45 + n * 0.3)}{transform:translate(1.6px,-1.6px)}}`).join('\n')}
${[1, 2, 3].map((n) => `@keyframes pulse${n}{0%,${percent(1.35 + n * 0.3)}{opacity:0;stroke-dashoffset:.3}${percent(1.36 + n * 0.3)}{opacity:1;stroke-dashoffset:.3}${percent(1.85 + n * 0.3)}{opacity:1;stroke-dashoffset:-1}${percent(1.86 + n * 0.3)},100%{opacity:0;stroke-dashoffset:-1}}`).join('\n')}
@keyframes turn0{${percent(turnStart)}{opacity:0}${percent(turnStart + turnFrame * CUBE_TURNS.length)}{opacity:1}}
${CUBE_TURNS.map((_, i) => `@keyframes turn${i + 1}{${percent(turnStart + turnFrame * i)}{opacity:1}${percent(turnStart + turnFrame * (i + 1))}{opacity:0}}`).join('\n')}
</style>`;

const usedMotion = (drawing) => {
  const used = (rule) => [...rule.matchAll(/(?:\.|@keyframes )([a-z]+\d?)/g)].some(([, name]) => drawing.includes(`class="${name.replace(/\d$/, '')}`));
  return MOTION.split('\n').filter((row) => !/^(\.|@keyframes)/.test(row) || used(row)).join('\n');
};
const still = (drawing) => drawing.replace(/<[^>]*class="(?:lit|turn turn|pulse)[^>]*\/>|<g class="turn turn\d">.*?<\/g>/g, '').replace(/ class="[^"]*"/g, '');
const svg = (box, label, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="${label}">\n${body}\n</svg>\n`;

function named(key, ground) {
  const { name, own } = MARKS[key];
  const g = GROUNDS[ground];
  const split = glyphs[name].d;
  const end = glyphs[name].end;
  const word = `<path d="${split.slice(0, own).join('')}" fill="${g.text}"/><path d="${split.slice(own).join('')}" fill="${g.own}"/>`;
  const caret = `<rect class="blink" x="${round(end + 4.4)}" y="22" width="11" height="26" rx="1.5" fill="${g.free}"/>`;
  return { width: round(end + 4.4 + 11 + 6), drawing: `${MARKS[key].draw(g)}${own ? word : `<path d="${split.join('')}" fill="${g.own}"/>`}${caret}` };
}

export function files(key) {
  const { label } = MARKS[key];
  const out = {};
  for (const ground of ['light', 'dark']) {
    const mark = MARKS[key].draw(GROUNDS[ground]);
    const logo = named(key, ground);
    out[`mark-${ground}.svg`] = svg('0 0 64 64', `${label} mark`, still(mark));
    out[`mark-animated-${ground}.svg`] = svg('0 0 64 64', `${label} mark`, `${usedMotion(mark)}\n${mark}`);
    out[`logo-${ground}.svg`] = svg(`0 0 ${logo.width} 64`, label, still(logo.drawing));
    out[`logo-animated-${ground}.svg`] = svg(`0 0 ${logo.width} 64`, label, `${usedMotion(logo.drawing)}\n${logo.drawing}`);
  }
  const plated = still(MARKS[key].draw(GROUNDS.dark));
  out['icon.svg'] = svg('0 0 64 64', `${label} icon`, `<rect width="64" height="64" rx="14" fill="${INK}"/>\n<g transform="translate(0 1)">${plated}</g>`);
  out['mark-mono.svg'] = svg(
    '0 0 64 64',
    `${label} mark`,
    still(MARKS[key].draw(GROUNDS.light))
      .replace(new RegExp(`fill="${INK}"`, 'g'), 'fill="none"')
      .replace(/(fill|stroke)="#[0-9a-f]{6}"/g, '$1="currentColor"'),
  );
  return out;
}
