import { createServer } from 'node:http';

const PAGE_SIZE = 100;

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

export async function serveGithubApi({ repos = [], releases = {}, failList = false, failReleases = false } = {}) {
  const requests = [];
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    requests.push({ path: url.pathname, authorization: request.headers.authorization });
    const reply = (status, body) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    if (url.pathname === '/orgs/Thurbeen/repos') {
      if (failList) return reply(502, { message: 'Bad Gateway' });
      const start = (Number(url.searchParams.get('page') ?? 1) - 1) * PAGE_SIZE;
      return reply(200, repos.slice(start, start + PAGE_SIZE));
    }
    if (failReleases) return reply(403, { message: 'rate limited' });
    const name = url.pathname.match(/^\/repos\/Thurbeen\/([^/]+)\/releases\/latest$/)?.[1];
    return releases[name] ? reply(200, { tag_name: releases[name] }) : reply(404, { message: 'Not Found' });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    requests,
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => server.close(),
  };
}
