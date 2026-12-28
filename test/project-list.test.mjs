import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { buildSite } from './support/build-site.mjs';
import { release, repo, serveGithubApi } from './support/github-api.mjs';

const cleanups = [];
after(() => Promise.all(cleanups.map((cleanup) => cleanup())));

async function buildWith(apiOptions) {
  const api = await serveGithubApi(apiOptions);
  cleanups.push(api.close);
  const site = await buildSite({ apiUrl: api.url });
  cleanups.push(site.remove);
  return { api, html: await site.read('index.html') };
}

const namesIn = (html) => [...html.matchAll(/<a class="name" href=".*?">(.*?)<\/a>/g)].map(([, name]) => name);
const groupOf = (html, id) => html.split('<section class="plugin-strip"').find((part) => part.includes(`id="g-${id}"`));
const snapshot = JSON.parse(await readFile(new URL('../snapshot.json', import.meta.url), 'utf8'));
const LEADS_AND_HIDDEN = ['thurbox', 'thurcast', 'vega', '.github', 'thurbeen.github.io'];

test('only public, live, original repositories that are neither leads nor hidden are listed', async () => {
  const { api, html } = await buildWith({
    repos: [
      repo('listed'),
      repo('secret-flag', { private: true }),
      repo('secret-visibility', { visibility: 'private' }),
      repo('internal', { visibility: 'internal' }),
      repo('forked', { fork: true }),
      repo('retired', { archived: true }),
      ...LEADS_AND_HIDDEN.map((name) => repo(name)),
    ],
  });
  assert.deepEqual(namesIn(html), ['listed']);
  assert.doesNotMatch(html, /secret-|internal|forked|retired/);
  assert.deepEqual(
    api.requests.map(({ path }) => path).sort(),
    ['/orgs/Thurbeen/repos', ...['listed', 'thurbox', 'thurcast', 'vega'].map((name) => `/repos/Thurbeen/${name}/releases`)],
  );
  assert.ok(api.requests.every(({ authorization }) => authorization === 'Bearer test-token'));
});

test('topics decide the group, mods first, and names are sorted', async () => {
  const { html } = await buildWith({
    repos: [
      repo('zeta'),
      repo('plugin', { topics: ['thurbox-fleet-plugins'] }),
      repo('fleet-tool', { topics: ['fleet'] }),
      repo('both', { topics: ['fleet', 'thurbox-mods'] }),
      repo('alpha', { topics: ['thurbox'] }),
    ],
  });
  assert.deepEqual(namesIn(groupOf(html, 'mods')), ['both']);
  assert.deepEqual(namesIn(groupOf(html, 'fleet')), ['fleet-tool', 'plugin']);
  assert.deepEqual(namesIn(groupOf(html, 'more')), ['alpha', 'zeta']);
});

test('a row shows the description, the language and the latest release, escaped', async () => {
  const { html } = await buildWith({
    repos: [
      repo('full', { description: 'Panes <b>& more</b>', language: 'Lua' }),
      repo('bare', { description: null, language: null }),
    ],
    releases: { full: [release('v1.2.3', '2026-12-02T10:00:00Z'), release('media', '2026-12-03T10:00:00Z')] },
  });
  assert.match(html, /<span class="desc">Panes &lt;b&gt;&amp; more&lt;\/b&gt;<\/span><span class="meta">Lua · v1\.2\.3<\/span>/);
  assert.match(html, />bare<\/a><span class="desc"><\/span><span class="meta"><\/span>/);
});

test('every page of the API answer is read', async () => {
  const { html } = await buildWith({ repos: Array.from({ length: 101 }, (_, index) => repo(`project-${index}`)) });
  assert.equal(namesIn(html).length, 101);
});

test('a failed release lookup costs a row its version, not the list its freshness', async () => {
  const { html } = await buildWith({ repos: [repo('fresh')], failReleases: true });
  assert.match(html, />fresh<\/a><span class="desc">About fresh<\/span><span class="meta">Rust<\/span>/);
});

for (const [failure, options] of [
  ['returns no repository', { repos: [] }],
  ['fails', { failList: true }],
]) {
  test(`the committed snapshot is listed when the API ${failure}`, async () => {
    const { html } = await buildWith(options);
    assert.ok(snapshot.length > 0);
    assert.deepEqual(namesIn(html).sort(), snapshot.map(({ name }) => name).sort());
  });
}
