import site from '../src/_data/site.json' with { type: 'json' };
import { fetchProjects } from './github-projects.mjs';
import { writeSnapshot } from './snapshot.mjs';

await writeSnapshot(await fetchProjects(site));
