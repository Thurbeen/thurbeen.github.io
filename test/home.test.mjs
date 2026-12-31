import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { buildSite } from './support/build-site.mjs';

let site;
let html;

before(async () => {
  site = await buildSite();
  html = await site.read('index.html');
});
after(() => site?.remove());

test('the headline is the only h1', () => {
  assert.deepEqual(html.match(/<h1[^>]*>.*?<\/h1>/gs), ['<h1>Open-source tools for <span class="hero-headline-phrase">running coding agents.</span></h1>']);
});

test('thurbox, thurcast and vega lead, in that order, with their links', () => {
  const start = html.slice(html.indexOf('id="start"'), html.indexOf('id="all"'));
  assert.deepEqual([...start.matchAll(/<h3>(?:<span class="mark">.*?<\/span>)?(.*?)<\/h3>/g)].map(([, name]) => name), ['thurbox', 'thurcast', 'vega']);
  assert.deepEqual([...start.matchAll(/<a href="(.*?)">(.*?) &rarr;<\/a>/g)].map(([, href, label]) => [label, href]), [
    ['Website', 'https://thurbox.thurbeen.eu/'],
    ['Install', 'https://thurbox.thurbeen.eu/docs/installation.html'],
    ['Fleet', 'https://thurbox.thurbeen.eu/#fleet'],
    ['Source', 'https://github.com/Thurbeen/thurbox'],
    ['Source', 'https://github.com/Thurbeen/thurcast'],
    ['Install', 'https://github.com/Thurbeen/vega#install'],
    ['Source', 'https://github.com/Thurbeen/vega'],
  ]);
});
