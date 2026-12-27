import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import htmlhint from 'htmlhint';
import { buildSite } from './support/build-site.mjs';

const PAGES = ['index.html', '404.html'];
const MAX_PAGE_BYTES = 50 * 1024;

let site;
const pages = {};

before(async () => {
  site = await buildSite({ siteUrl: 'https://site.test' });
  for (const page of PAGES) pages[page] = await site.read(page);
});
after(() => site?.remove());

test('the site is two pages, the icon, robots.txt and the sitemap', async () => {
  assert.deepEqual((await readdir(site.output, { recursive: true })).sort(), [
    '404.html',
    'index.html',
    'mark.svg',
    'robots.txt',
    'sitemap.xml',
  ]);
});

for (const page of PAGES) {
  test(`${page} runs no script and loads nothing from another host`, () => {
    const html = pages[page];
    assert.doesNotMatch(html, /<script|<iframe|<form|\son\w+=|javascript:|@import|@font-face|http-equiv/i);
    const loaded = [
      ...html.matchAll(/<link[^>]*\shref="([^"]*)"/g),
      ...html.matchAll(/\s(?:src|srcset|poster|data)="([^"]*)"/g),
      ...html.matchAll(/url\(([^)]*)\)/g),
    ].map(([, url]) => url);
    assert.ok(loaded.length > 0);
    assert.deepEqual([...new Set(loaded)], ['/mark.svg']);
  });

  test(`${page} has one h1, its landmarks and a skip link that comes first`, () => {
    const html = pages[page];
    for (const element of ['h1', 'header', 'main', 'footer', 'nav']) {
      assert.equal(html.match(new RegExp(`<${element}[ >]`, 'g'))?.length, 1, element);
    }
    assert.match(html, /<body>\s*<a class="skip" href="#main">/);
    assert.match(html, /<main id="main"/);
    assert.match(html, /<html lang="en">/);
  });

  test(`${page} weighs less than 50 KB with its styles`, () => {
    assert.match(pages[page], /<style>[^<]+<\/style>/);
    assert.ok(Buffer.byteLength(pages[page]) < MAX_PAGE_BYTES);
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
