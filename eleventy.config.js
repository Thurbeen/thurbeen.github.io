import { publishDemos } from './lib/demo-media.mjs';

export default function (config) {
  config.addPassthroughCopy('src/mark.svg');
  config.addPassthroughCopy('src/fonts');
  config.addPassthroughCopy('src/logo');
  config.addGlobalData('siteUrl', process.env.SITE_URL || 'https://thurbeen.github.io');
  config.addFilter('absoluteUrl', (path, base) => new URL(path, base).href);
  config.on('eleventy.after', ({ directories, results }) =>
    publishDemos(results.map(({ content }) => String(content)), directories.output),
  );
}

export const config = {
  dir: { input: 'src', output: '_site' },
};
