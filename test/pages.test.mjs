import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import htmlhint from 'htmlhint';
import content from '../src/_data/site.json' with { type: 'json' };
import { buildSite } from './support/build-site.mjs';

const PAGES = ['index.html', '404.html'];
const EMBLEM = `/emblem/thurbeen-${content.emblem}.svg`;
const FONTS = ['inter', 'jetbrains-mono', 'press-start-2p'];
const fontUrls = FONTS.map((font) => `/fonts/${font}.woff2`);
const LEAD_LOGOS = content.leads.flatMap(({ logo, logoInView }) =>
  [logo, logoInView].filter(Boolean).map((file) => `/logo/${file}`),
);
const IMAGES = {
  'index.html': ['/mark.svg', EMBLEM, ...LEAD_LOGOS],
  '404.html': ['/mark.svg', '/logo/thurbeen-mark-boot.svg'],
};
const MAX_PAGE_BYTES = 50 * 1024;

let site;
const pages = {};

before(async () => {
  site = await buildSite({ siteUrl: 'https://site.test' });
  for (const page of PAGES) pages[page] = await site.read(page);
});
after(() => site?.remove());

test('the site is two pages, the fonts with their licences, the icon, the logos, robots.txt and the sitemap', async () => {
  assert.deepEqual((await readdir(site.output, { recursive: true })).sort(), [
    '404.html',
    'emblem',
    EMBLEM.slice(1),
    'fonts',
    ...FONTS.flatMap((font) => [`fonts/${font}-OFL.txt`, `fonts/${font}.woff2`]),
    'index.html',
    'logo',
    'logo/thurbeen-mark-boot.svg',
    'logo/thurbox-mark-boot.svg',
    'logo/thurcast-mark-turntable.svg',
    'logo/thurcast-mark.svg',
    'logo/vega-mark-animated.svg',
    'logo/vega-mark.svg',
    'mark.svg',
    'robots.txt',
    'sitemap.xml',
  ]);
});

for (const page of PAGES) {
  test(`${page} runs no script and loads nothing from another host`, () => {
    const html = pages[page];
    assert.doesNotMatch(html, /<script|<iframe|<form|\son\w+=|javascript:|@import|http-equiv/i);
    const loaded = [
      ...html.matchAll(/<link[^>]*\shref="([^"]*)"/g),
      ...html.matchAll(/\s(?:src|srcset|poster|data)="([^"]*)"/g),
      ...html.matchAll(/url\("?([^)"]*)"?\)/g),
    ].map(([, url]) => url);
    assert.ok(loaded.length > 0);
    assert.deepEqual([...new Set(loaded)].sort(), [...IMAGES[page], ...fontUrls].sort());
  });

  test(`${page} has one h1, its landmarks and a skip link that comes first`, () => {
    const html = pages[page];
    for (const element of ['h1', 'header', 'main', 'footer', 'nav']) {
      assert.equal(html.match(new RegExp(`<${element}[ >]`, 'g'))?.length, 1, element);
    }
    assert.match(html, /<body>\s*<a class="skip" href="#main">/);
    assert.match(html, /<main id="main"/);
    assert.match(html, /<html lang="en">/);
    for (const list of html.match(/<(?:ul|ol) [^>]*>/g)) assert.match(list, / role="list"/);
  });

  test(`${page} weighs less than 50 KB with its styles and images`, async () => {
    assert.match(pages[page], /<style>[^<]+<\/style>/);
    const images = await Promise.all(IMAGES[page].map((image) => site.read(image)));
    assert.ok(Buffer.byteLength([pages[page], ...images].join('')) < MAX_PAGE_BYTES);
  });

  test(`${page} passes htmlhint`, async () => {
    const rules = JSON.parse(await readFile(new URL('../.htmlhintrc', import.meta.url), 'utf8'));
    assert.deepEqual(htmlhint.HTMLHint.verify(pages[page], rules).map(({ line, message }) => `${line}: ${message}`), []);
  });

  test(`${page} links inside the site from its root, to sections that exist`, () => {
    const internal = [...pages[page].matchAll(/href="([^"]*)"/g)]
      .map(([, href]) => href)
      .filter((href) => !href.startsWith('https://') && href !== '#main');
    for (const href of internal) {
      assert.match(href, /^\/(#[\w-]+|mark\.svg)?$/);
      const section = href.split('#')[1];
      if (section) assert.match(pages['index.html'], new RegExp(`id="${section}"`));
    }
  });
}

test('the 404 page leads back to the projects', () => {
  assert.match(pages['404.html'], /<h1>Nothing at this address\.<\/h1>/);
  assert.match(pages['404.html'], /<a [^>]*href="\/">Back to the projects\.?<\/a>/);
});

test('the sitemap and robots.txt name the address the site is served at', async () => {
  assert.match(await site.read('sitemap.xml'), /<loc>https:\/\/site\.test\/<\/loc>/);
  assert.match(await site.read('robots.txt'), /^User-agent: \*\nAllow: \/\n\nSitemap: https:\/\/site\.test\/sitemap\.xml\n$/);
});
