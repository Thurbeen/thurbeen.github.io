import { readFile } from 'node:fs/promises';
import { prepareDemo } from '../../lib/demo-media.mjs';
import { fetchProjects, fetchReleases } from '../../lib/github-projects.mjs';
import { groupProjects, withVersion } from '../../lib/projects.mjs';
import { describeOrigin, findDemo } from '../../lib/releases.mjs';
import { readSnapshot } from '../../lib/snapshot.mjs';

const warn = (message, error) => console.warn(`::warning::${message}: ${error.message}`);

async function releasesIfReadable(name) {
  try {
    return await fetchReleases(name);
  } catch (error) {
    warn(`${name} is listed without its release and demo`, error);
    return null;
  }
}

async function demoIfAvailable({ name, releases }, file) {
  if (!releases) return null;
  const video = findDemo(releases, file);
  if (!video && !file) return null;
  try {
    if (!video) throw new Error(`no release holds ${file}`);
    return { ...(await prepareDemo(name, video)), origin: describeOrigin(name, video, releases) };
  } catch (error) {
    warn(`${name} is shown without its demo`, error);
    return null;
  }
}

async function loadProjects({ leads, ...site }) {
  const demoFiles = Object.fromEntries(leads.map(({ name, demo }) => [name, demo.file]));
  try {
    const projects = await fetchProjects(site, releasesIfReadable);
    return await Promise.all(
      projects.map(async (project) => ({
        ...withVersion(project),
        demo: await demoIfAvailable(project, demoFiles[project.name]),
      })),
    );
  } catch (error) {
    warn('GitHub is unavailable, listing the committed snapshot without demos', error);
    return readSnapshot();
  }
}

export default async function () {
  const site = JSON.parse(await readFile(new URL('./site.json', import.meta.url), 'utf8'));
  const projects = await loadProjects(site);
  return {
    groups: groupProjects(projects, site),
    demos: Object.fromEntries(projects.map(({ name, demo }) => [name, demo])),
  };
}
