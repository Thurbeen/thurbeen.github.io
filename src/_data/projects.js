import { fetchProjects, groupProjects } from '../../lib/github-projects.mjs';
import { readSnapshot } from '../../lib/snapshot.mjs';
import site from './site.json' with { type: 'json' };

async function loadProjects() {
  try {
    return await fetchProjects(site);
  } catch (error) {
    console.warn(`::warning::GitHub is unavailable, listing the committed snapshot: ${error.message}`);
    return readSnapshot();
  }
}

export default async () => groupProjects(await loadProjects(), site);
