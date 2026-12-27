import { readFile } from 'node:fs/promises';
import { fetchLatestRelease, fetchProjects, groupProjects } from '../../lib/github-projects.mjs';
import { readSnapshot } from '../../lib/snapshot.mjs';

async function releaseIfReadable(name) {
  try {
    return await fetchLatestRelease(name);
  } catch (error) {
    console.warn(`::warning::${name} is listed without its release: ${error.message}`);
    return null;
  }
}

async function loadProjects(site) {
  try {
    return await fetchProjects(site, releaseIfReadable);
  } catch (error) {
    console.warn(`::warning::GitHub is unavailable, listing the committed snapshot: ${error.message}`);
    return readSnapshot();
  }
}

export default async function () {
  const site = JSON.parse(await readFile(new URL('./site.json', import.meta.url), 'utf8'));
  return groupProjects(await loadProjects(site), site);
}
