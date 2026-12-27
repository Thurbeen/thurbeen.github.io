import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, '../..');

export const UNREACHABLE_API = 'http://127.0.0.1:1';

export async function buildSite({ apiUrl = UNREACHABLE_API, siteUrl = 'https://site.test', mediaCache, env = {} } = {}) {
  const workspace = await mkdtemp(path.join(tmpdir(), 'thurbeen-site-'));
  const output = path.join(workspace, 'site');
  const { stdout, stderr } = await run(process.execPath, ['node_modules/@11ty/eleventy/cmd.cjs', `--output=${output}`], {
    cwd: root,
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      GITHUB_API_URL: apiUrl,
      GITHUB_TOKEN: 'test-token',
      SITE_URL: siteUrl,
      MEDIA_CACHE_DIR: mediaCache ?? path.join(workspace, 'media-cache'),
      ...env,
    },
  });
  return {
    output,
    log: stdout + stderr,
    read: (name) => readFile(path.join(output, name), 'utf8'),
    readBytes: (name) => readFile(path.join(output, name)),
    remove: () => rm(workspace, { recursive: true }),
  };
}
