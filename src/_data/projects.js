import { readFile } from 'node:fs/promises';
import { fetchProjects, groupProjects } from '../../lib/github-projects.mjs';
import { readSnapshot } from '../../lib/snapshot.mjs';

async function loadProjects() {
  try {
    return await fetchProjects();
  } catch (error) {
    console.warn(`GitHub is unavailable, listing the committed snapshot: ${error.message}`);
    return readSnapshot();
  }
}

export default async function () {
  const site = JSON.parse(await readFile(new URL('./site.json', import.meta.url), 'utf8'));
  return groupProjects(await loadProjects(), site);
}
