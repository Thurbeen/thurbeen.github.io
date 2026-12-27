const PAGE_SIZE = 100;
const ANSWER_TIMEOUT_MS = 20_000;
const DOWNLOAD_TIMEOUT_MS = 300_000;

const apiUrl = process.env.GITHUB_API_URL || 'https://api.github.com';

async function request(path, { accept = 'application/vnd.github+json', timeout = ANSWER_TIMEOUT_MS } = {}) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`${apiUrl}${path}`, {
    headers: { accept, ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error(`${response.url} answered ${response.status}`);
  return response;
}

const lastPageOf = (response) => Number(response.headers.get('link')?.match(/[?&]page=(\d+)[^>]*>; rel="last"/)?.[1] ?? 1);

async function requestEveryPage(path) {
  const pagePath = (page) => `${path}${path.includes('?') ? '&' : '?'}per_page=${PAGE_SIZE}&page=${page}`;
  const first = await request(pagePath(1));
  const otherPages = Array.from({ length: lastPageOf(first) - 1 }, (_, index) => pagePath(index + 2));
  const others = await Promise.all(otherPages.map(request));
  return (await Promise.all([first, ...others].map((response) => response.json()))).flat();
}

const isListable = (repository) =>
  repository.private === false &&
  repository.visibility === 'public' &&
  repository.fork === false &&
  repository.archived === false;

export async function fetchReleases(name) {
  const releases = await requestEveryPage(`/repos/Thurbeen/${name}/releases`);
  return releases
    .filter(({ draft }) => !draft)
    .map(({ tag_name, published_at, assets }) => ({
      tag: tag_name,
      publishedAt: published_at,
      videos: assets
        .filter((asset) => asset.name.endsWith('.mp4'))
        .map(({ id, name: file, size, created_at }) => ({ id, file, size, uploadedAt: created_at })),
    }));
}

export async function downloadAsset(name, id) {
  const response = await request(`/repos/Thurbeen/${name}/releases/assets/${id}`, {
    accept: 'application/octet-stream',
    timeout: DOWNLOAD_TIMEOUT_MS,
  });
  return response.body;
}

export async function fetchProjects({ hide }, releasesOf = fetchReleases) {
  const listable = (await requestEveryPage('/orgs/Thurbeen/repos?type=public')).filter(isListable);
  if (listable.length === 0) throw new Error('GitHub returned no public repository');
  const projects = await Promise.all(
    listable
      .filter(({ name }) => !hide.includes(name))
      .map(async ({ name, html_url, description, language, topics }) => ({
        name,
        url: html_url,
        description,
        language,
        topics,
        releases: await releasesOf(name),
      })),
  );
  return projects.sort((a, b) => a.name.localeCompare(b.name));
}
