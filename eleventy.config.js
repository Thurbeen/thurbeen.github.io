export default function (config) {
  config.addPassthroughCopy('src/mark.svg');
  config.addGlobalData('siteUrl', process.env.SITE_URL || 'https://thurbeen.github.io');
  config.addFilter('absoluteUrl', (path, base) => new URL(path, base).href);
}

export const config = {
  dir: { input: 'src', output: '_site' },
};
