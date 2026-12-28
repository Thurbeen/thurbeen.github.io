import { readFileSync } from 'node:fs';

const source = (name) => readFileSync(new URL(`../src/logo/${name}`, import.meta.url), 'utf8');
const drawingOf = (svg) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')).trim();

const PICTURE_WIDTH = 64;
const ROW_HEIGHT = 80;
const TICKS_PER_SECOND = 24;
const CALM_TICKS = 2;

const mix = (from, to, share) => from + (to - from) * share;
const nearest = (value, unit) => Math.round(value / unit) * unit;
const short = (value) => String(Number(value.toFixed(3)));

function easeInOut(progress) {
  let [low, high] = [0, 1];
  for (let i = 0; i < 20; i += 1) {
    const at = (low + high) / 2;
    const x = 3 * at * (1 - at) ** 2 * 0.42 + 3 * at ** 2 * (1 - at) * 0.58 + at ** 3;
    if (x < progress) low = at;
    else high = at;
  }
  return 3 * low ** 2 - 2 * low ** 3;
}

function valueAt(stops, share, ease = (progress) => progress) {
  const next = stops.findIndex(([at]) => at > share);
  if (next < 1) return stops.at(next)[1];
  const [[start, from], [end, to]] = [stops[next - 1], stops[next]];
  return mix(from, to, ease((share - start) / (end - start)));
}

function film(name, seconds, still, pictureAt) {
  const rows = new Map([[still, 0]]);
  const pictures = [[still]];
  const changes = [];
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick += 1) {
    const picture = pictureAt(tick / TICKS_PER_SECOND, (tick - (tick % CALM_TICKS)) / TICKS_PER_SECOND);
    const key = picture.join('');
    if (!rows.has(key)) {
      rows.set(key, pictures.length);
      pictures.push(picture);
    }
    const row = rows.get(key);
    if (row !== changes.at(-1)?.row) changes.push({ share: tick / TICKS_PER_SECOND / seconds, row });
  }
  const keyframes = changes.map(({ share, row }) => `${Number((share * 100).toFixed(2))}%{translate:0 -${row}em}`).join('');
  return {
    frames: pictures.map((picture) => picture.join('')),
    css: `@media (prefers-reduced-motion:no-preference){.film-${name}{animation:film-${name} ${seconds}s step-end infinite}@keyframes film-${name}{${keyframes}}}\n`,
    svg: strip(pictures),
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

function around(text, part) {
  const at = text.indexOf(part);
  if (at < 0) throw new Error(`the mark has no ${part}`);
  return [text.slice(0, at), text.slice(at + part.length)];
}

const run = (route, colour, travelled) =>
  travelled >= 0 && travelled <= 1
    ? `<path pathLength="1" d="${route}" fill="none" stroke="${colour}" stroke-width="3" stroke-linecap="round" stroke-dasharray=".3 1" stroke-dashoffset="${short(mix(0.3, -1, travelled))}" opacity=".9"/>`
    : '';
const lit = (shape, colour, opacity) => (opacity ? `<${shape} fill="${colour}" fill-opacity="${short(opacity)}"/>` : '');
const glowAt = (stops, share) => nearest(valueAt(stops, share, easeInOut), 0.14);

const COLOURS = ['#6eff6e', '#ffb627', '#ff5c54'];
const wrap = (value) => ((value % 1) + 1) % 1;

function thurboxFilm() {
  const seconds = 7.5;
  const blinkSeconds = 1.5;
  const still = drawingOf(source('thurbox-mark.svg'));
  const cursor = '<rect x="31" y="20.5" width="12" height="5.5" rx="1" fill="#6eff6e"/>';
  const [box, rest] = around(still, cursor);
  const nodesAt = rest.indexOf('<circle');
  const [tree, nodes] = [rest.slice(0, nodesAt), rest.slice(nodesAt)];
  const routes = ['M32 34 V40 H14 V44', 'M32 34 V44', 'M32 34 V40 H50 V44'];
  const blink = [[0, 1], [0.5, 1], [0.62, 0.15], [0.88, 0.15], [1, 1]];
  const glow = [[0, 0], [0.07, 0], [0.14, 0.7], [0.32, 0], [1, 0]];
  return film('thurbox', seconds, still, (now, calm) => {
    const turn = (time, i) => wrap(time / seconds - i / 3);
    const cursorOpacity = nearest(valueAt(blink, wrap(calm / blinkSeconds), easeInOut), 0.05);
    return [
      box,
      cursor.replace('/>', ` opacity="${short(cursorOpacity)}"/>`),
      tree,
      ...routes.map((route, i) => run(route, COLOURS[i], turn(now, i) / 0.09)),
      nodes,
      ...COLOURS.map((colour, i) => lit(`circle cx="${14 + 18 * i}" cy="50" r="3.9"`, colour, glowAt(glow, turn(calm, i)))),
    ].filter(Boolean);
  });
}

function thurcastFilm() {
  const seconds = 3;
  const still = drawingOf(source('thurcast-mark.svg'));
  const turntable = source('thurcast-mark-turntable.svg');
  const faces = {
    away: 'M41 15.13L32 20.26V30.26L41 25.13Z',
    left: 'M23 15.13L32 20.26V30.26L23 25.13Z',
    right: 'M41 15.13L32 20.26V30.26L41 25.13Z',
  };
  const top = '<path d="M32 10L41 15.13L32 20.26L23 15.13Z" fill="#6eff6e"/>';
  const [behind] = around(still, top);
  const right = `<path d="${faces.right}" fill="#23862f"/>`;
  const [, before] = around(still, right);
  const stops = (face) => {
    const [, frames] = turntable.match(new RegExp(`@keyframes t-${face}\\{(.*?\\})\\}`, 's'));
    return [...frames.matchAll(/([\d.]+)%\{transform:translate\((.*?)px,(.*?)px\) skewY\((.*?)deg\) scaleX\((.*?)\);fill:#(..)(..)(..);opacity:(\d)\}/g)].map(
      ([, at, x, y, skew, scale, red, green, blue, opacity]) => [Number(at) / 100, [x, y, skew, scale, ...[red, green, blue].map((hex) => parseInt(hex, 16)), opacity].map(Number)],
    );
  };
  const turns = Object.entries(faces).map(([face, shape]) => ({ shape, stops: stops(face) }));
  const faceAt = ({ shape, stops: all }, share) => {
    const [x, y, skew, scale, red, green, blue, opacity] = all[0][1].map((_, i) => valueAt(all.map(([at, values]) => [at, values[i]]), share));
    if (opacity < 0.5) return '';
    const fill = [red, green, blue].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('');
    return `<path d="${shape}" fill="#${fill}" transform="translate(${short(x)} ${short(y)}) skewY(${short(skew)}) scale(${short(scale)} 1)"/>`;
  };
  return film('thurcast', seconds, still, (_, calm) => {
    const share = calm / seconds;
    const [away, ...sides] = turns.map((turn) => faceAt(turn, share));
    const turnedTop = top.replace('/>', ` transform="translate(32 15.13) scale(1 .57) rotate(${short(90 * (1 - share))}) scale(1 1.754386) translate(-32 -15.13)"/>`);
    return [behind, away, turnedTop, ...sides, before].filter(Boolean);
  });
}

function vegaFilm() {
  const seconds = 9;
  const answerDelay = 0.3;
  const still = drawingOf(source('vega-mark.svg'));
  const [star] = still.match(/<path d="M22 8[^>]*\/>/);
  const [behind, before] = around(still, star);
  const routes = [...still.matchAll(/<path pathLength="1" d="([^"]*)"/g)].map(([, route]) => route);
  const diamonds = [...before.matchAll(/<path d="([^"]*Z)"/g)].map(([, shape]) => shape);
  const size = [[0, 1], [0.07, 1.12], [0.45, 0.82], [0.88, 1], [1, 1]];
  const strength = [[0, 1], [0.07, 1], [0.45, 0.7], [0.88, 1], [1, 1]];
  const glow = [[0, 0], [0.14, 0], [0.2, 0.7], [0.42, 0], [1, 0]];
  return film('vega', seconds, still, (now, calm) => {
    const turn = (time, i) => wrap((time - i * answerDelay) / seconds);
    const scale = nearest(valueAt(size, calm / seconds, easeInOut), 0.02);
    const opacity = nearest(valueAt(strength, calm / seconds, easeInOut), 0.05);
    return [
      behind,
      star.replace('/>', ` opacity="${short(opacity)}" transform="translate(22 23) scale(${short(scale)}) translate(-22 -23)"/>`),
      before,
      ...routes.map((route, i) => run(route, COLOURS[i], (turn(now, i) - 0.071) / 0.079)),
      ...diamonds.map((shape, i) => lit(`path d="${shape}"`, COLOURS[i], glowAt(glow, turn(calm, i)))),
    ].filter(Boolean);
  });
}

export const drawFilms = () => ({ thurbox: thurboxFilm(), thurcast: thurcastFilm(), vega: vegaFilm() });
