import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

async function inTemporaryDirectory(work) {
  const directory = await mkdtemp(path.join(tmpdir(), 'thurbeen-video-'));
  try {
    return await work(directory);
  } finally {
    await rm(directory, { recursive: true });
  }
}

export const drawVideo = (size) =>
  inTemporaryDirectory(async (directory) => {
    const file = path.join(directory, 'video.mp4');
    await run('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `testsrc=size=${size}:duration=1:rate=10`, '-pix_fmt', 'yuv420p', file]);
    return readFile(file);
  });

export function padVideo(video, bytes) {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(bytes);
  header.write('free', 4);
  return Buffer.concat([video, header, Buffer.alloc(bytes - header.length)]);
}

export const measureVideo = (video) =>
  inTemporaryDirectory(async (directory) => {
    const file = path.join(directory, 'video.mp4');
    await writeFile(file, video);
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height', '-of', 'csv=p=0', file]);
    return stdout.trim();
  });
