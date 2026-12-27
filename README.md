# thurbeen.github.io

The website of the Thurbeen organisation: one static page and a 404 page, built with
[Eleventy](https://www.11ty.dev/) and served by GitHub Pages at <https://thurbeen.github.io/>.

```sh
npm ci
npm run dev       # serve the site locally and rebuild on change
npm test          # build the site against a fake GitHub API and check the pages
npm run build     # write the site to _site/
npm run snapshot  # refresh snapshot.json from GitHub
npm run emblems   # redraw the animated logos in src/_includes/emblem and src/logo
```

## Where the content comes from

| Content | Source |
| --- | --- |
| The three leading projects, every fixed text, the group topics and the hidden repositories | `src/_data/site.json` |
| Every other project: name, description, language, latest release | The public GitHub API, read at each build |
| The same list when the API cannot return it | `snapshot.json` |
| The demo videos | The releases of each project, read at each build |
| The look: colours, fonts, panels | Copied from the site of [thurbox](https://github.com/Thurbeen/thurbox/tree/main/website) |
| The logo of a leading project | `logo` of the lead in `src/_data/site.json`: a square SVG in `src/logo`, or no value for none |
| The logo it plays once when it scrolls into view | `logoInView` of the lead: an animated SVG in `src/logo` that ends as `logo`. Browsers without scroll timelines keep `logo` |
| The Thurcast logo | `brand/icon.svg` and `brand/icon-animated.svg` of [thurcast](https://github.com/Thurbeen/thurcast), copied to `src/logo` |
| The VEGA logo | `brand/vega-mark.svg` and `brand/vega-mark-animated.svg` of [vega](https://github.com/Thurbeen/vega), copied to `src/logo` |
| The animated logo | `emblem` in `src/_data/site.json`: `boot`, `dispatch` or `drop`, drawn by `lib/emblems.mjs` |

A repository is listed when it is public, not a fork, not archived and not hidden. Its topics
choose its group: `thurbox-mods`, then `thurbox-fleet-plugins` or `fleet`, otherwise "More
projects". To change a row, edit the description or the topics of its repository on GitHub.

`.github/workflows/pages.yml` tests and builds every pull request, and deploys on a push to
`main`, on demand and once a day. The API allows few requests without a token, so set
`GITHUB_TOKEN` when a local build falls back to the snapshot.

## Demo videos

The build downloads each video, cuts its poster and serves both from the site; none is committed.
It needs `ffmpeg`. Downloads stay in `.cache/media`, and a video over 8 MB is served as 720p H.264.

- A listed project shows the MP4 of its latest release, or of a release tagged `media` or
  `media-…`. Attach one to a release and it appears at the next daily build.
- A leading project shows the file that `demo.file` names in `src/_data/site.json`, from whichever
  release holds it. When the video changes, check `demo.text`, which says what it shows.
- A video that cannot be downloaded or read is left out, and so are all of them when the list comes
  from the snapshot.

The fonts in `src/fonts` are under the SIL Open Font License, next to their licences.

## Upkeep

Two things need a person:

- GitHub disables the daily run after 60 days without activity in the repository. Turn it back on
  with `gh workflow enable pages.yml`.
- Run `npm run snapshot` and commit the result after a listed repository is archived or made
  private, so that a fallback cannot show it again.
