import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { groupProjects } from '../lib/github-projects.mjs';
import { repo, serveGithubApi } from './support/github-api.mjs';

const run = promisify(execFile);
const root = new URL('..', import.meta.url);

test('a lead or hidden project stays out of the list, wherever the list comes from', () => {
  const everything = { id: 'more', topics: [] };
  const projects = ['lead', 'hidden', 'listed'].map((name) => ({ name, topics: [] }));
  const groups = groupProjects(projects, { groups: [everything], leads: [{ name: 'lead' }], hide: ['hidden'] });
  assert.deepEqual(groups.flatMap(({ repos }) => repos.map(({ name }) => name)), ['listed']);
});

test('a snapshot is refused when a release cannot be read', async (context) => {
  const api = await serveGithubApi({ repos: [repo('half-read')], failReleases: true });
  context.after(api.close);
  const fetchAsTheSnapshotDoes = `import { fetchProjects } from './lib/github-projects.mjs';
    await fetchProjects({ leads: [], hide: [] });`;
  await assert.rejects(
    run(process.execPath, ['--input-type=module', '--eval', fetchAsTheSnapshotDoes], {
      cwd: root,
      env: { PATH: process.env.PATH, GITHUB_API_URL: api.url },
    }),
    /releases\/latest answered 403/,
  );
});
