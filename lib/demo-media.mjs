import { execFile } from 'node:child_process';
import { createWriteStream, existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';
import { downloadAsset } from './github-projects.mjs';

const run = promisify(execFile);
const cacheDirectory = process.env.MEDIA_CACHE_DIR || '.cache/media';
const LARGEST_SERVED_AS_IS = 8 * 1024 * 1024;
const POSTER_WIDTH = 1280;
const POSTER_POSITION = 0.54;

const ffmpeg = (...options) => run('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...options]);

async function probe(file) {
  const { stdout } = await run('ffprobe', [
    ...['-v', 'error', '-select_streams', 'v:0', '-of', 'json'],
    ...['-show_entries', 'stream=width,height:format=duration', file],
  ]);
  const { streams, format } = JSON.parse(stdout);
  return { width: streams[0].width, height: streams[0].height, duration: Number(format.duration) };
}

const encodeForPhones = (source, target) =>
  ffmpeg(
    ...['-i', source, '-vf', 'scale=-2:720,fps=30', '-c:v', 'libx264', '-crf', '30', '-pix_fmt', 'yuv420p'],
    ...['-c:a', 'aac', '-movflags', '+faststart', target],
  );

async function cutPoster(video, poster) {
  const { duration } = await probe(video);
  await ffmpeg('-ss', String(duration * POSTER_POSITION), '-i', video, '-frames:v', '1', '-vf', `scale='min(${POSTER_WIDTH},iw)':-2`, poster);
}

async function fetchVideo(project, { id, size }, video, poster) {
  const workspace = await mkdtemp(path.join(cacheDirectory, 'fetch-'));
  const downloaded = path.join(workspace, 'downloaded.mp4');
  const encoded = path.join(workspace, 'encoded.mp4');
  const cut = path.join(workspace, 'poster.webp');
  try {
    await pipeline(await downloadAsset(project, id), createWriteStream(downloaded));
    const isHeavy = size > LARGEST_SERVED_AS_IS;
    if (isHeavy) await encodeForPhones(downloaded, encoded);
    const served = isHeavy ? encoded : downloaded;
    await cutPoster(served, cut);
    await rename(cut, poster);
    await rename(served, video);
  } finally {
    await rm(workspace, { recursive: true });
  }
}

export async function prepareDemo(project, asset) {
  const name = `${project}-${asset.id}`;
  const video = path.join(cacheDirectory, `${name}.mp4`);
  const poster = path.join(cacheDirectory, `${name}.webp`);
  await mkdir(cacheDirectory, { recursive: true });
  if (!existsSync(video) || !existsSync(poster)) await fetchVideo(project, asset, video, poster);
  const { width, height } = await probe(video);
  return { src: `/media/${name}.mp4`, poster: `/media/${name}.webp`, width, height };
}

async function keepInCache(shown) {
  const cached = await readdir(cacheDirectory);
  await Promise.all(cached.filter((file) => !shown.has(file)).map((file) => rm(path.join(cacheDirectory, file), { recursive: true })));
}

export async function publishDemos(pages, outputDirectory) {
  const shown = new Set(pages.flatMap((page) => page.match(/(?<=")\/media\/[\w.-]+(?=")/g) ?? []).map((url) => path.basename(url)));
  if (shown.size === 0) return;
  const target = path.join(outputDirectory, 'media');
  await mkdir(target, { recursive: true });
  await Promise.all([...shown].map((file) => copyFile(path.join(cacheDirectory, file), path.join(target, file))));
  if (process.env.CI) await keepInCache(shown);
}
