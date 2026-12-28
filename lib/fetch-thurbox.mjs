import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const target = new URL('../src/thurbox/', import.meta.url).pathname;
const files = {
  LICENSE: 'LICENSE',
  ...Object.fromEntries(
    [
      ...['variables', 'base', 'layout', 'components', 'landing'].map((name) => `css/${name}.css`),
      'js/main.js',
      ...['inter', 'jetbrains-mono', 'press-start-2p'].map((name) => `assets/fonts/${name}-400.woff2`),
    ].map((file) => [file, `website/${file}`]),
  ),
};

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
}

const { sha } = await (await get('https://api.github.com/repos/Thurbeen/thurbox/commits/main')).json();
const contents = await Promise.all(
  Object.entries(files).map(async ([file, source]) => [
    file,
    Buffer.from(await (await get(`https://raw.githubusercontent.com/Thurbeen/thurbox/${sha}/${source}`)).arrayBuffer()),
  ]),
);
for (const [file, bytes] of contents) {
  await mkdir(path.dirname(path.join(target, file)), { recursive: true });
  await writeFile(path.join(target, file), bytes);
}
await writeFile(
  path.join(target, 'SOURCE.txt'),
  `Unedited files of https://github.com/Thurbeen/thurbox/tree/${sha}/website\nRefresh them with: npm run thurbox\n`,
);
