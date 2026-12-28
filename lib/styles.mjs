import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PurgeCSS } from 'purgecss';
import { drawFilms } from './films.mjs';

const source = path.resolve(import.meta.dirname, '../src');
const styles = [...['variables', 'base', 'layout', 'components', 'landing'].map((name) => `thurbox/css/${name}.css`), 'site.css'];

const absentFeatures = [/^story/, /^st-/, /^doom-o/, /^copy/, /^code-block/, /^tui-demo/, /^hero-press/];

export async function publishStyles(pages, outputDirectory) {
  const [mainScript, siteScript, ...sheets] = await Promise.all(['thurbox/js/main.js', 'site.js', ...styles].map((file) => readFile(path.join(source, file), 'utf8')));
  const [{ css }] = await new PurgeCSS().purge({
    content: [...pages.map((raw) => ({ raw, extension: 'html' })), { raw: mainScript + siteScript, extension: 'js' }],
    css: [{ raw: [...sheets, ...Object.values(drawFilms()).map((film) => film.css)].join('\n') }],
    keyframes: true,
    blocklist: absentFeatures,
  });
  await mkdir(path.join(outputDirectory, 'css'), { recursive: true });
  await writeFile(path.join(outputDirectory, 'css/site.css'), css.replace(/\n\s+/g, '\n'));
}
