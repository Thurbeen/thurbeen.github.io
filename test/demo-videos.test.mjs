import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import site from '../src/_data/site.json' with { type: 'json' };
import { buildSite } from './support/build-site.mjs';
import { asset, release, repo, serveGithubApi } from './support/github-api.mjs';
import { drawVideo, measureVideo, padVideo } from './support/video.mjs';

const small = await drawVideo('320x200');
const LEADS = site.leads.map(({ name }) => name);
const demoFile = (name) => site.leads.find((lead) => lead.name === name).demo.file;

const cleanups = [];
after(() => Promise.all(cleanups.map((cleanup) => cleanup())));

async function buildWith(apiOptions, siteOptions) {
  const api = await serveGithubApi(apiOptions);
  cleanups.push(api.close);
  const built = await buildSite({ apiUrl: api.url, ...siteOptions });
  cleanups.push(built.remove);
  return { api, built, html: await built.read('index.html') };
}

const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const videosIn = (html) => html.match(/<video[^>]*>/g) ?? [];
const leadIn = (html, name) => html.split('<li class="lead">').find((part) => part.includes(`${name}</h3>`));
const rowOf = (html, name) => html.split('<li>').find((part) => part.includes(`class="name" href="https://github.com/Thurbeen/${name}"`));

test('each lead plays its video from the site, still until asked, and says where it comes from', async () => {
  const { built, html } = await buildWith({
    repos: LEADS.map((name) => repo(name)),
    pageSize: 2,
    releases: {
      thurbox: [
        release('v3.0.0', '2026-12-20T10:00:00Z'),
        release('v3.1.0', '2026-12-27T10:00:00Z'),
        release('media', '2026-11-11T10:00:00Z', [
          asset(1, 'another-clip.mp4', '2026-12-26T10:00:00Z', small),
          asset(2, demoFile('thurbox'), '2026-12-21T10:00:00Z', small),
        ]),
      ],
      thurcast: [
        release('media', '2026-12-10T10:00:00Z', [asset(5, demoFile('thurcast'), '2026-12-10T10:00:00Z', small)]),
        release('media-demo-1', '2026-12-26T10:00:00Z', [asset(3, demoFile('thurcast'), '2026-12-26T10:00:00Z', small)]),
        release('v0.1.0', '2026-12-16T10:00:00Z'),
      ],
      vega: [
        release('v0.7.1', '2026-12-23T10:00:00Z'),
        release('v0.7.0', '2026-12-19T10:00:00Z'),
        release('v0.1.0', '2026-12-17T10:00:00Z', [asset(4, demoFile('vega'), '2026-12-17T10:00:00Z', small)]),
      ],
    },
  });
  const origins = {
    thurbox: 'Uploaded 21 December 2026. thurbox is now at v3.1.0.',
    thurcast: 'Uploaded 26 December 2026.',
    vega: 'Shows v0.1.0. vega is now at v0.7.1.',
  };
  for (const { name, demo } of site.leads) {
    const lead = leadIn(html, name);
    const [video, ...others] = videosIn(lead);
    assert.equal(others.length, 0);
    assert.equal(attribute(video, 'width'), '320');
    assert.equal(attribute(video, 'height'), '200');
    assert.equal(attribute(video, 'preload'), 'none');
    assert.match(video, /\scontrols[\s>]/);
    assert.match(video, /\splaysinline[\s>]/);
    assert.doesNotMatch(video, /autoplay|loop/);
    assert.equal(attribute(video, 'aria-label'), `Demo of ${name}`);
    assert.match(attribute(video, 'src'), /^\/media\/[\w.-]+\.mp4$/);
    assert.deepEqual(await built.readBytes(attribute(video, 'src')), small);
    assert.equal((await built.readBytes(attribute(video, 'poster'))).toString('latin1', 8, 12), 'WEBP');
    assert.ok(lead.replaceAll('&#39;', "'").includes(demo.text));
    assert.ok(lead.includes(origins[name]), origins[name]);
  }
  const caption = leadIn(html, 'thurbox').match(/<figcaption>[\s\S]*<\/figcaption>/)[0];
  assert.match(caption, /<strong>This video shows custom mods, which a plain install does not have\.<\/strong>/);
  for (const mod of ['thurbox-mission-control', 'thurbox-code-review', 'thurbox-status-cards']) {
    assert.ok(caption.includes(`<a href="https://github.com/Thurbeen/${mod}">`), mod);
  }
  assert.equal((await readdir(path.join(built.output, 'media'))).length, 6);
});

test('a listed project shows a closed demo when its latest or a media release holds one', async () => {
  const { html } = await buildWith({
    repos: [repo('latest'), repo('media-only'), repo('outdated'), repo('without')],
    releases: {
      latest: [release('v2', '2026-12-02T10:00:00Z', [asset(1, 'demo.mp4', '2026-12-02T10:00:00Z', small)])],
      'media-only': [release('media', '2026-12-02T10:00:00Z', [asset(2, 'lens.mp4', '2026-12-02T10:00:00Z', small)])],
      outdated: [
        release('v2', '2026-12-02T10:00:00Z', [asset(3, 'demo.gif', '2026-12-02T10:00:00Z', small)]),
        release('v1', '2026-12-01T10:00:00Z', [asset(4, 'demo.mp4', '2026-12-01T10:00:00Z', small)]),
      ],
      without: [{ ...release('v2', '2026-12-02T10:00:00Z', [asset(5, 'demo.mp4', '2026-12-02T10:00:00Z', small)]), draft: true }],
    },
  });
  for (const [name, origin] of [
    ['latest', 'Shows v2.'],
    ['media-only', 'Uploaded 2 December 2026.'],
  ]) {
    const row = rowOf(html, name);
    assert.match(row, /<details>\s*<summary>Demo<span class="visually-hidden"> of [\w-]+<\/span><\/summary>/);
    assert.equal(videosIn(row).length, 1);
    assert.equal(attribute(videosIn(row)[0], 'preload'), 'none');
    assert.ok(row.includes(origin));
  }
  for (const name of ['outdated', 'without']) assert.doesNotMatch(rowOf(html, name), /<details|<video/);
  assert.match(rowOf(html, 'media-only'), /<span class="meta">Rust<\/span>/);
});

test('a video that cannot be fetched or read is left out and the build succeeds', async () => {
  const { built, html } = await buildWith({
    repos: [repo('unavailable'), repo('broken'), repo('fine')],
    releases: {
      unavailable: [release('v1', '2026-12-01T10:00:00Z', [asset(1, 'demo.mp4', '2026-12-01T10:00:00Z')])],
      broken: [release('v1', '2026-12-01T10:00:00Z', [asset(2, 'demo.mp4', '2026-12-01T10:00:00Z', Buffer.from('no video'))])],
      fine: [release('v1', '2026-12-01T10:00:00Z', [asset(3, 'demo.mp4', '2026-12-01T10:00:00Z', small)])],
    },
  });
  for (const name of ['unavailable', 'broken']) {
    assert.doesNotMatch(rowOf(html, name), /<video/);
    assert.match(rowOf(html, name), /Rust · v1/);
  }
  assert.equal(videosIn(rowOf(html, 'fine')).length, 1);
  assert.equal((await readdir(path.join(built.output, 'media'))).length, 2);
});

test('a video over 8 MB is served as 720p H.264, and fetched once for several builds', async () => {
  const mediaCache = await sharedCache();
  const heavy = padVideo(await drawVideo('1920x1080'), 9 * 1024 * 1024);
  const options = {
    repos: [repo('heavy')],
    releases: { heavy: [release('v1', '2026-12-01T10:00:00Z', [asset(1, 'demo.mp4', '2026-12-01T10:00:00Z', heavy)])] },
  };
  const { built, html } = await buildWith(options, { mediaCache });
  const [video] = videosIn(rowOf(html, 'heavy'));
  const served = await built.readBytes(attribute(video, 'src'));
  assert.equal(await measureVideo(served), 'h264,1280,720');
  assert.ok(served.length < 1024 * 1024);
  assert.equal(attribute(video, 'height'), '720');

  const again = await buildWith(options, { mediaCache });
  assert.equal(videosIn(again.html).length, 1);
  assert.ok(!again.api.requests.some(({ path: requested }) => requested.includes('/assets/')));
});

test('a lead whose video is in no release is reported by the build', async () => {
  const { built, html } = await buildWith({
    repos: [repo('vega')],
    releases: { vega: [release('v1', '2026-12-01T10:00:00Z', [asset(1, 'renamed.mp4', '2026-12-01T10:00:00Z', small)])] },
  });
  assert.equal(videosIn(html).length, 0);
  assert.ok(built.log.includes(`::warning::vega is shown without its demo: no release holds ${demoFile('vega')}`));
});

test('releases that cannot be read are reported once, not as a missing video', async () => {
  const { built } = await buildWith({ repos: [repo('vega')], failReleases: true });
  assert.deepEqual(built.log.match(/::warning::vega is \w+/g), ['::warning::vega is listed']);
});

const projectWithDemo = (name, id) => ({
  repos: [repo(name)],
  releases: { [name]: [release('v1', '2026-12-01T10:00:00Z', [asset(id, 'demo.mp4', '2026-12-01T10:00:00Z', small)])] },
});

async function sharedCache() {
  const mediaCache = await mkdtemp(path.join(tmpdir(), 'thurbeen-cache-'));
  cleanups.push(() => rm(mediaCache, { recursive: true }));
  return mediaCache;
}

test('a workflow run keeps only the videos it shows for the next run', async () => {
  const mediaCache = await sharedCache();
  const env = { CI: 'true' };
  await buildWith(projectWithDemo('tool', 1), { mediaCache, env });
  await buildWith(projectWithDemo('tool', 2), { mediaCache, env });
  assert.deepEqual((await readdir(mediaCache)).sort(), ['tool-2.mp4', 'tool-2.webp']);
});

test('builds that share a cache on one machine leave each other their videos', async () => {
  const mediaCache = await sharedCache();
  await buildWith(projectWithDemo('one', 1), { mediaCache });
  await buildWith(projectWithDemo('two', 2), { mediaCache });
  assert.deepEqual((await readdir(mediaCache)).sort(), ['one-1.mp4', 'one-1.webp', 'two-2.mp4', 'two-2.webp']);

  const together = await Promise.all([1, 2, 3].map(() => buildWith(projectWithDemo('three', 3), { mediaCache })));
  for (const { html } of together) assert.equal(videosIn(html).length, 1);
});
