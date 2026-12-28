import { writeFile } from 'node:fs/promises';
import { drawBoot } from './boot.mjs';
import { drawFilms } from './films.mjs';
import { drawStill } from './marks.mjs';

const films = Object.entries(drawFilms()).map(([name, { svg }]) => [`${name}-film.svg`, svg]);
for (const [file, svg] of [...Object.entries(drawBoot()), ['thurbeen-mark.svg', drawStill()], ...films]) {
  await writeFile(new URL(`../src/logo/${file}`, import.meta.url), svg);
}
