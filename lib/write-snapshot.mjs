import { fetchProjects } from './github-projects.mjs';
import { writeSnapshot } from './snapshot.mjs';

await writeSnapshot(await fetchProjects());
