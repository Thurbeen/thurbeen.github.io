import { readFileSync } from 'node:fs';
import { files, LOOP_SECONDS } from './family.mjs';

const site = JSON.parse(readFileSync(new URL('../src/_data/site.json', import.meta.url), 'utf8'));
const FILMED = ['thurbeen', ...site.leads.map(({ name }) => name)];
const FILM_GROUNDS = ['light', 'dark'];

const PICTURE_WIDTH = 64;
const ROW_HEIGHT = 80;
const PICTURES_PER_SECOND = 12;

const mix = (from, to, share) => from + (to - from) * share;
const short = (value) => Number(value.toFixed(2));

function bezier(x1, y1, x2, y2) {
  const along = (first, second, t) => 3 * first * t * (1 - t) ** 2 + 3 * second * t ** 2 * (1 - t) + t ** 3;
  return (progress) => {
    let [low, high] = [0, 1];
    for (let i = 0; i < 20; i += 1) {
      const t = (low + high) / 2;
      if (along(x1, x2, t) < progress) low = t;
      else high = t;
    }
    return along(y1, y2, low);
  };
}

const EASINGS = {
  linear: (progress) => progress,
  'step-end': () => 0,
  'ease-in': bezier(0.42, 0, 1, 1),
  'ease-out': bezier(0, 0, 0.58, 1),
  'ease-in-out': bezier(0.42, 0, 0.58, 1),
};

function valueAt(stops, share, ease) {
  const next = stops.findIndex(([at]) => at > share);
  if (next < 1) return stops.at(next)[1];
  const [[start, from], [end, to]] = [stops[next - 1], stops[next]];
  return mix(from, to, ease((share - start) / (end - start)));
}

const AT_REST = { opacity: '1', transform: 'none', 'stroke-dashoffset': '0' };
const declarations = (text) => text.split(';').filter(Boolean).map((declaration) => declaration.split(':'));
const rulesByClass = (text) =>
  [...text.matchAll(/([.\w,]+)\{([^}]*)\}/g)].flatMap(([, selectors, values]) => selectors.split(',').map((selector) => [selector.slice(1), declarations(values)]));

function amount(value) {
  const [, number] = value.match(/^(?:scale\()?(-?[\d.]+)\)?$/) ?? [null, value === 'none' ? 1 : null];
  if (number === null) throw new Error(`a film cannot show ${value}`);
  return Number(number);
}

function readMotion(style) {
  const keyframes = Object.fromEntries(
    [...style.matchAll(/@keyframes (\w+)\{(.*)\}\n/g)].map(([, name, steps]) => [
      name,
      [...steps.matchAll(/([\d.%,]+)\{([^}]*)\}/g)]
        .flatMap(([, shares, values]) => shares.split(',').map((share) => [parseFloat(share) / 100, declarations(values)]))
        .sort(([one], [other]) => one - other),
    ]),
  );
  const [moving, played] = style.match(/@media \(prefers-reduced-motion:no-preference\)\{\n(.*?)\n\}\n/s);
  const atRest = style.replace(moving, '').replace(/@keyframes.*\n/g, '');
  return {
    restOf: (classes) => Object.fromEntries(rulesByClass(atRest).filter(([name]) => classes.includes(name)).flatMap(([, values]) => values)),
    animationsOf: (classes) =>
      rulesByClass(played)
        .filter(([name]) => classes.includes(name))
        .map(([, values]) => Object.fromEntries(values).animation.split(' '))
        .map(([name, , easing]) => ({ steps: keyframes[name], ease: EASINGS[easing] })),
  };
}

function centreOf(element) {
  const numbers = element.match(/ d="([^"]*)"/)[1].match(/-?[\d.]+/g).map(Number);
  const middle = (values) => short((Math.min(...values) + Math.max(...values)) / 2);
  return [middle(numbers.filter((_, i) => i % 2 === 0)), middle(numbers.filter((_, i) => i % 2 === 1))];
}

function actor(element, motion) {
  const classes = element.match(/^<\w+[^>]* class="([^"]*)"/)?.[1].split(' ') ?? [];
  const { opacity: restOpacity, ...fixed } = motion.restOf(classes);
  const rest = { ...AT_REST, ...(restOpacity && { opacity: restOpacity }) };
  const animations = motion.animationsOf(classes);
  const plain = element.replace(/ class="[^"]*"/, '');
  const fixedAttributes = Object.entries(fixed).map(([property, value]) => ` ${property}="${value}"`).join('');
  const propertiesOf = ({ steps }) => [...new Set(steps.flatMap(([, values]) => values.map(([property]) => property)))];
  const stopsOf = ({ steps }, property) => {
    const given = steps.flatMap(([share, values]) => values.filter(([name]) => name === property).map(([, value]) => [share, amount(value)]));
    return [...(given[0][0] > 0 ? [[0, amount(rest[property])]] : []), ...given, ...(given.at(-1)[0] < 1 ? [[1, amount(rest[property])]] : [])];
  };
  const tracks = animations.flatMap((animation) => propertiesOf(animation).map((property) => ({ property, stops: stopsOf(animation, property), ease: animation.ease })));

  return (share) => {
    const now = Object.fromEntries(Object.entries(rest).map(([property, value]) => [property, amount(value)]));
    for (const { property, stops, ease } of tracks) now[property] = short(valueAt(stops, share, ease));
    if (now.opacity === 0) return '';
    const [x, y] = now.transform === 1 ? [] : centreOf(element);
    const attributes = [
      fixedAttributes,
      now['stroke-dashoffset'] === 0 ? '' : ` stroke-dashoffset="${now['stroke-dashoffset']}"`,
      now.opacity === 1 ? '' : ` opacity="${now.opacity}"`,
      now.transform === 1 ? '' : ` transform="translate(${x} ${y}) scale(${now.transform}) translate(${-x} ${-y})"`,
    ].join('');
    return plain.replace(/\/?>/, (end) => `${attributes}${end}`);
  };
}

function strip(pictures) {
  const uses = new Map();
  for (const part of pictures.flat()) uses.set(part, (uses.get(part) ?? 0) + 1);
  const shared = [...uses].filter(([, count]) => count > 1).map(([part]) => part);
  const drawn = (part) => (shared.includes(part) ? `<use href="#p${shared.indexOf(part)}"/>` : part);
  const height = pictures.length * ROW_HEIGHT;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PICTURE_WIDTH}" height="${height}" viewBox="0 0 ${PICTURE_WIDTH} ${height}">
<defs>
${shared.map((part, i) => `<g id="p${i}">${part}</g>`).join('\n')}
</defs>
${pictures.map((picture, row) => `<g transform="translate(0 ${row * ROW_HEIGHT})">${picture.map(drawn).join('')}</g>`).join('\n')}
</svg>
`;
}

function film(name, ground) {
  const animated = files(name)[`mark-animated-${ground}.svg`];
  const [, style, drawing] = animated.match(/<style>\n(.*?)<\/style>\n(.*)\n<\/svg>/s);
  const motion = readMotion(style);
  const actors = drawing.match(/<g [^>]*>.*?<\/g>|<[^>]*\/>/g).map((element) => actor(element, motion));
  const rows = new Map();
  const pictures = [];
  const changes = [];
  for (let tick = 0; tick < LOOP_SECONDS * PICTURES_PER_SECOND; tick += 1) {
    const share = tick / PICTURES_PER_SECOND / LOOP_SECONDS;
    const picture = actors.map((at) => at(share)).filter(Boolean);
    const key = picture.join('');
    if (!rows.has(key)) {
      rows.set(key, pictures.length);
      pictures.push(picture);
    }
    const row = rows.get(key);
    if (row !== changes.at(-1)?.row) changes.push({ share, row });
  }
  const keyframes = changes.map(({ share, row }) => `${short(share * 100)}%{translate:0 ${row ? `-${row}em` : 0}}`).join('');
  return {
    css: `@media (prefers-reduced-motion:no-preference){.film-${name}{animation:film-${name} ${LOOP_SECONDS}s step-end infinite}@keyframes film-${name}{${keyframes}}}\n`,
    frames: pictures.map((picture) => picture.join('')),
    svg: strip(pictures),
  };
}

export const drawFilms = () =>
  Object.fromEntries(
    FILMED.map((name) => {
      const [light, dark] = FILM_GROUNDS.map((ground) => film(name, ground));
      if (light.css !== dark.css) throw new Error(`the two ${name} films change picture at different moments`);
      return [name, { css: light.css, light, dark }];
    }),
  );
