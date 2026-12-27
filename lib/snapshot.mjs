import { readFile, writeFile } from 'node:fs/promises';

const snapshotFile = new URL('../snapshot.json', import.meta.url);

export const readSnapshot = async () => JSON.parse(await readFile(snapshotFile, 'utf8'));

export const writeSnapshot = (projects) => writeFile(snapshotFile, `${JSON.stringify(projects, null, 2)}\n`);
