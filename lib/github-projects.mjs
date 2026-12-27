const PAGE_SIZE = 100;
const REQUEST_TIMEOUT_MS = 20_000;

const apiUrl = process.env.GITHUB_API_URL || 'https://api.github.com';

function request(path) {
  const token = process.env.GITHUB_TOKEN;
  return fetch(`${apiUrl}${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

async function readJson(response) {
  if (!response.ok) throw new Error(`${response.url} answered ${response.status}`);
  return response.json();
}

async function fetchRepositories() {
  const repositories = [];
  for (let page = 1; ; page++) {
    const batch = await readJson(
      await request(`/orgs/Thurbeen/repos?type=public&per_page=${PAGE_SIZE}&page=${page}`),
    );
    repositories.push(...batch);
    if (batch.length < PAGE_SIZE) return repositories;
  }
}

async function fetchLatestRelease(name) {
  try {
    const response = await request(`/repos/Thurbeen/${name}/releases/latest`);
    if (response.status === 404) return null;
    return (await readJson(response)).tag_name;
  } catch (error) {
    console.warn(`::warning::${name} is listed without its release: ${error.message}`);
    return null;
  }
}

const isListable = (repository) =>
  repository.private === false &&
  repository.visibility === 'public' &&
  repository.fork === false &&
  repository.archived === false;

export async function fetchProjects({ leads, hide }) {
  const placedElsewhere = new Set([...leads.map(({ name }) => name), ...hide]);
  const listable = (await fetchRepositories()).filter(isListable);
  if (listable.length === 0) throw new Error('GitHub returned no public repository');
  const projects = await Promise.all(
    listable.filter(({ name }) => !placedElsewhere.has(name)).map(async ({ name, html_url, description, language, topics }) => ({
      name,
      url: html_url,
      description,
      language,
      topics,
      release: await fetchLatestRelease(name),
    })),
  );
  return projects.sort((a, b) => a.name.localeCompare(b.name));
}

export function groupProjects(projects, { groups }) {
  const groupOf = ({ topics }) =>
    groups.find((group) => group.topics.some((topic) => topics.includes(topic))) ?? groups.at(-1);
  return groups
    .map((group) => ({ ...group, repos: projects.filter((project) => groupOf(project) === group) }))
    .filter(({ repos }) => repos.length > 0);
}
