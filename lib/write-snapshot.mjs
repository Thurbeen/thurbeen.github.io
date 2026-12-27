import site from '../src/_data/site.json' with { type: 'json' };
import { fetchProjects } from './github-projects.mjs';
import { snapshotOf } from './projects.mjs';
import { writeSnapshot } from './snapshot.mjs';

await writeSnapshot(snapshotOf(await fetchProjects(site), site));
