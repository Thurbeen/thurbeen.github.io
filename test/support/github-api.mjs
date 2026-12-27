import { createServer } from 'node:http';

export const repo = (name, overrides = {}) => ({
  name,
  html_url: `https://github.com/Thurbeen/${name}`,
  description: `About ${name}`,
  language: 'Rust',
  topics: [],
  private: false,
  visibility: 'public',
  fork: false,
  archived: false,
  ...overrides,
});

export const release = (tag, publishedAt, assets = []) => ({
  tag_name: tag,
  draft: false,
  prerelease: true,
  published_at: publishedAt,
  assets,
});

export const asset = (id, name, createdAt, bytes) => ({ id, name, size: bytes?.length ?? 0, created_at: createdAt, bytes });

export async function serveGithubApi({
  repos = [],
  releases = {},
  pageSize = 100,
  failList = false,
  failReleases = false,
} = {}) {
  const requests = [];
  const assets = new Map(
    Object.values(releases)
      .flat()
      .flatMap((entry) => entry.assets)
      .map((entry) => [entry.id, entry]),
  );
  const server = createServer((request, response) => {
    const url = new URL(request.url, `http://${request.headers.host}`);
    requests.push({ path: url.pathname, authorization: request.headers.authorization });
    const reply = (status, body, headers = {}) => {
      response.writeHead(status, { 'content-type': 'application/json', ...headers });
      response.end(JSON.stringify(body));
    };
    const replyPage = (items) => {
      const page = Number(url.searchParams.get('page') ?? 1);
      const last = Math.ceil(items.length / pageSize);
      url.searchParams.set('page', last);
      const link = last > 1 && page < last ? { link: `<${url}>; rel="next", <${url}>; rel="last"` } : {};
      reply(200, items.slice((page - 1) * pageSize, page * pageSize), link);
    };
    if (url.pathname === '/orgs/Thurbeen/repos') {
      return failList ? reply(502, { message: 'Bad Gateway' }) : replyPage(repos);
    }
    const assetId = url.pathname.match(/\/releases\/assets\/(\d+)$/)?.[1];
    if (assetId) {
      const { bytes } = assets.get(Number(assetId));
      if (!bytes) return reply(500, { message: 'Unavailable' });
      response.writeHead(200, { 'content-type': 'application/octet-stream' });
      return response.end(bytes);
    }
    if (failReleases) return reply(403, { message: 'rate limited' });
    const name = url.pathname.match(/^\/repos\/Thurbeen\/([^/]+)\/releases$/)?.[1];
    return name ? replyPage(releases[name] ?? []) : reply(404, { message: 'Not Found' });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    requests,
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => server.close(),
  };
}
