import { latestVersion } from './releases.mjs';

const withoutLeadsAndHidden = (projects, { leads, hide }) => {
  const placedElsewhere = new Set([...leads.map(({ name }) => name), ...hide]);
  return projects.filter(({ name }) => !placedElsewhere.has(name));
};

export function groupProjects(projects, site) {
  const { groups } = site;
  const listed = withoutLeadsAndHidden(projects, site);
  const groupOf = ({ topics }) =>
    groups.find((group) => group.topics.some((topic) => topics.includes(topic))) ?? groups.at(-1);
  return groups
    .map((group) => ({ ...group, repos: listed.filter((project) => groupOf(project) === group) }))
    .filter(({ repos }) => repos.length > 0);
}

export const withVersion = ({ releases, ...project }) => ({ ...project, release: latestVersion(releases ?? [])?.tag ?? null });

export const snapshotOf = (projects, site) => withoutLeadsAndHidden(projects, site).map(withVersion);
