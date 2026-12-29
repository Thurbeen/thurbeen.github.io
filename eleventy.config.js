import { publishDemos } from './lib/demo-media.mjs';
import { publishStyles } from './lib/styles.mjs';

export default function (config) {
  config.addPassthroughCopy('brand/*/*.svg');
  config.addPassthroughCopy('src/logo');
  config.addPassthroughCopy({
    'src/thurbox/assets': 'assets',
    'src/font-licences': 'assets/fonts',
    'src/thurbox/js': 'js',
    'src/thurbox/LICENSE': 'js/LICENSE.txt',
    'src/site.js': 'js/site.js',
  });
  config.addWatchTarget('src/**/*.css');
  config.addGlobalData('siteUrl', process.env.SITE_URL || 'https://thurbeen.github.io');
  config.addFilter('absoluteUrl', (path, base) => new URL(path, base).href);
  config.on('eleventy.after', async ({ directories, results }) => {
    const pages = results.map(({ content }) => String(content));
    await Promise.all([publishDemos(pages, directories.output), publishStyles(pages, directories.output)]);
  });
}

export const config = {
  dir: { input: 'src', output: '_site' },
};
