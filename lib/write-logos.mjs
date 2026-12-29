import { mkdir, writeFile } from 'node:fs/promises';
import { files, MARKS } from './family.mjs';
import { drawFilms } from './films.mjs';

for (const name of Object.keys(MARKS)) {
  const set = new URL(`../brand/${name}/`, import.meta.url);
  await mkdir(set, { recursive: true });
  for (const [file, svg] of Object.entries(files(name))) await writeFile(new URL(file, set), svg);
}

for (const [name, { light, dark }] of Object.entries(drawFilms())) {
  for (const [ground, { svg }] of Object.entries({ light, dark })) {
    await writeFile(new URL(`../src/logo/${name}-film-${ground}.svg`, import.meta.url), svg);
  }
}
