import { mkdir, writeFile } from 'node:fs/promises';
import { drawEmblems } from './emblems.mjs';

const directory = new URL('../src/_includes/emblem/', import.meta.url);

await mkdir(directory, { recursive: true });
for (const [name, svg] of Object.entries(drawEmblems())) {
  await writeFile(new URL(`thurbeen-${name}.svg`, directory), svg);
}
