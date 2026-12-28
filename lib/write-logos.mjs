import { writeFile } from 'node:fs/promises';
import { drawBoot } from './boot.mjs';
import { drawLoops } from './loops.mjs';

for (const [file, svg] of Object.entries({ ...drawBoot(), ...drawLoops() })) {
  await writeFile(new URL(`../src/logo/${file}`, import.meta.url), svg);
}
