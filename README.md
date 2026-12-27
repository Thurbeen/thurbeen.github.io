# thurbeen.github.io

The website of the Thurbeen organisation: one static page and a 404 page, built with
[Eleventy](https://www.11ty.dev/) and served by GitHub Pages at <https://thurbeen.github.io/>.

```sh
npm ci
npm run dev       # serve the site locally and rebuild on change
npm test          # build the site against a fake GitHub API and check the pages
npm run build     # write the site to _site/
npm run snapshot  # refresh snapshot.json from GitHub
```

## Where the content comes from

| Content | Source |
| --- | --- |
| The three leading projects, every fixed text, the group topics and the hidden repositories | `src/_data/site.json` |
| Every other project: name, description, language, latest release | The public GitHub API, read at each build |
| The same list when the API fails | `snapshot.json` |

A repository is listed when it is public, not a fork, not archived and not hidden. Its topics
choose its group: `thurbox-mods`, then `thurbox-fleet-plugins` or `fleet`, otherwise "More
projects". To change a row, edit the description or the topics of its repository on GitHub.

`.github/workflows/pages.yml` tests and builds every pull request, and deploys on a push to
`main`, on demand and once a day. The API allows few requests without a token, so set
`GITHUB_TOKEN` when a local build falls back to the snapshot.
