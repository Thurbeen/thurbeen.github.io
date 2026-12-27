import { mkdir, writeFile } from 'node:fs/promises';
import { drawEmblems, drawMarks } from './emblems.mjs';

const emblems = new URL('../src/_includes/emblem/', import.meta.url);
const logos = new URL('../src/logo/', import.meta.url);

await mkdir(emblems, { recursive: true });
await mkdir(logos, { recursive: true });
for (const [name, svg] of Object.entries(drawEmblems())) {
  await writeFile(new URL(`thurbeen-${name}.svg`, emblems), svg);
}
for (const [file, svg] of Object.entries(drawMarks())) {
  await writeFile(new URL(file, logos), svg);
}
