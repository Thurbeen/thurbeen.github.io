import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import htmlhint from 'htmlhint';
import content from '../src/_data/site.json' with { type: 'json' };
import { buildSite } from './support/build-site.mjs';

const PAGES = ['index.html', '404.html'];
const FONTS = ['inter', 'jetbrains-mono', 'press-start-2p'];
const SHARED = ['/css/site.css', '/assets/fonts/press-start-2p-400.woff2', '/assets/fonts/jetbrains-mono-400.woff2', '/js/site.js', '/js/main.js'];
const filmsOf = (name) => [`/logo/${name}-film-light.svg`, `/logo/${name}-film-dark.svg`];
const THURBEEN = ['/brand/thurbeen/icon.svg', '/brand/thurbeen/mark-light.svg', '/brand/thurbeen/mark-dark.svg', ...filmsOf('thurbeen')];
const IMAGES = {
  'index.html': [...THURBEEN, ...content.leads.flatMap(({ name }) => filmsOf(name))],
  '404.html': THURBEEN,
};
const MAX_PAGE_BYTES = 50 * 1024;

let site;
const pages = {};

before(async () => {
  site = await buildSite({ siteUrl: 'https://site.test' });
  for (const page of PAGES) pages[page] = await site.read(page);
});
after(() => site?.remove());

test('the site is two pages, their styles, scripts, fonts with their licences, and logos, robots.txt and the sitemap', async () => {
  const files = (await readdir(site.output, { recursive: true })).filter((file) => !file.startsWith('logo') && !file.startsWith('brand'));
  assert.deepEqual(files.sort(), [
    '404.html',
    'assets',
    'assets/fonts',
    ...FONTS.flatMap((font) => [`assets/fonts/${font}-400.woff2`, `assets/fonts/${font}-OFL.txt`]),
    'css',
    'css/site.css',
    'index.html',
    'js',
    'js/LICENSE.txt',
    'js/main.js',
    'js/site.js',
    'robots.txt',
    'sitemap.xml',
  ]);
});

test('the only scripts are the site\'s own and the thurbox one, unedited, with its hidden game off', async () => {
  for (const page of PAGES) {
    assert.deepEqual(pages[page].match(/<script[^>]*>/g), ['<script src="/js/site.js">', '<script src="/js/main.js">']);
    assert.doesNotMatch(pages[page], /data-assets/);
  }
  assert.equal(await site.read('js/main.js'), await readFile(new URL('../src/thurbox/js/main.js', import.meta.url), 'utf8'));
});

async function runSiteScript(elements) {
  let report;
  class IntersectionObserver {
    constructor(callback) { report = callback; }
    observe() {}
  }
  new Function('document', 'IntersectionObserver', await site.read('js/site.js'))({ querySelectorAll: (selector) => elements[selector] ?? [] }, IntersectionObserver);
  return report;
}

test('the thurbox script cannot start a video', async () => {
  const video = { play: () => assert.fail('a video started by itself') };
  await runSiteScript({ video: [video] });
  assert.equal(video.play(), undefined);
});

test('a logo rests while it is out of view', async () => {
  const classes = new Set();
  const target = { classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) } };
  const report = await runSiteScript({ '.mark': [target] });
  report([{ target, isIntersecting: false }]);
  assert.deepEqual([...classes], ['is-away']);
  report([{ target, isIntersecting: true }]);
  assert.deepEqual([...classes], []);
});

for (const page of PAGES) {
  test(`${page} loads nothing from another host`, () => {
    const html = pages[page];
    assert.doesNotMatch(html, /<iframe|<form|\son\w+=|javascript:|@import|http-equiv|autoplay/i);
    const loaded = [
      ...html.matchAll(/<link[^>]*\shref="([^"]*)"/g),
      ...html.matchAll(/\s(?:src|srcset|poster|data)="([^"]*)"/g),
      ...html.matchAll(/url\("?([^)"]*)"?\)/g),
    ].map(([, url]) => url);
    assert.ok(loaded.length > 0);
    assert.deepEqual([...new Set(loaded)].sort(), [...IMAGES[page], ...SHARED].sort());
  });

  test(`${page} has one h1, its landmarks and a skip link that comes first`, () => {
    const html = pages[page];
    for (const element of ['h1', 'header', 'main', 'footer', 'nav']) {
      assert.equal(html.match(new RegExp(`<${element}[ >]`, 'g'))?.length, 1, element);
    }
    assert.match(html, /<body>\s*<a class="skip-link" href="#main">/);
    assert.match(html, /<main id="main"/);
    assert.match(html, /<html lang="en">/);
    for (const list of html.match(/<(?:ul|ol) [^>]*>/g)) assert.match(list, / role="list"/);
  });

  test(`${page} weighs less than 50 KB with its styles`, async () => {
    const styles = await site.read('css/site.css');
    assert.ok(Buffer.byteLength(pages[page] + styles) < MAX_PAGE_BYTES);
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
      assert.match(href, /^\/(#[\w-]+|brand\/thurbeen\/icon\.svg|css\/site\.css|assets\/fonts\/[\w-]+\.woff2)?$/);
      const section = href.split('#')[1];
      if (section) assert.match(pages['index.html'], new RegExp(`id="${section}"`));
    }
  });
}

test('the 404 page leads back to the projects', () => {
  assert.match(pages['404.html'], /<h1>\s*Nothing at\s*<span class="hero-headline-phrase">this address\.<\/span>\s*<\/h1>/);
  assert.match(pages['404.html'], /<a [^>]*href="\/">Back to the projects\.?<\/a>/);
});

test('the sitemap and robots.txt name the address the site is served at', async () => {
  assert.match(await site.read('sitemap.xml'), /<loc>https:\/\/site\.test\/<\/loc>/);
  assert.match(await site.read('robots.txt'), /^User-agent: \*\nAllow: \/\n\nSitemap: https:\/\/site\.test\/sitemap\.xml\n$/);
});
