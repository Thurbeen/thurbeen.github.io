import site from './src/_data/site.json' with { type: 'json' };

export default function (config) {
  config.addPassthroughCopy('src/mark.svg');
  config.addPassthroughCopy(`src/emblem/thurbeen-${site.emblem}.svg`);
  config.addGlobalData('siteUrl', process.env.SITE_URL || 'https://thurbeen.github.io');
  config.addFilter('absoluteUrl', (path, base) => new URL(path, base).href);
}

export const config = {
  dir: { input: 'src', output: '_site' },
};
