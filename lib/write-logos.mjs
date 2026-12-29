import { mkdir, writeFile } from 'node:fs/promises';
import { files, MARKS } from './family.mjs';

for (const name of Object.keys(MARKS)) {
  const set = new URL(`../brand/${name}/`, import.meta.url);
  await mkdir(set, { recursive: true });
  for (const [file, svg] of Object.entries(files(name))) await writeFile(new URL(file, set), svg);
}
