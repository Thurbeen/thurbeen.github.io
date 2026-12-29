# thurbeen.github.io

The website of the Thurbeen organisation: one static page and a 404 page, built with
[Eleventy](https://www.11ty.dev/) and served by GitHub Pages at <https://thurbeen.github.io/>.

```sh
npm ci
npm run dev       # serve the site locally and rebuild on change
npm test          # build the site against a fake GitHub API and check the pages
npm run build     # write the site to _site/
npm run snapshot  # refresh snapshot.json from GitHub
npm run logos     # redraw the five logo sets in brand/ and the films in src/logo
npm run thurbox   # refresh src/thurbox from the thurbox website
```

## Where the content comes from

| Content | Source |
| --- | --- |
| The three leading projects, every fixed text, the group topics and the hidden repositories | `src/_data/site.json` |
| Every other project: name, description, language, latest release | The public GitHub API, read at each build |
| The same list when the API cannot return it | `snapshot.json` |
| The demo videos | The releases of each project, read at each build |
| The look: styles, script, fonts | `src/thurbox`: unedited files of the [thurbox website](https://github.com/Thurbeen/thurbox/tree/main/website). `SOURCE.txt` names their commit, and `npm run thurbox` refreshes them |
| What this site adds to that look or changes in it, such as the "Pause animations" control | `src/site.css`, and `src/site.js`, which stops videos from starting by themselves and rests a moving logo that is out of view |
| The logos of thurbeen, thurbox, thurcast, vega and thurstack | `brand/<name>/`, all drawn here by `lib/family.mjs`; [`brand/README.md`](brand/README.md) holds the rules. The other repositories copy their set from `brand/<name>/` |
| The lettering in the logos | `lib/glyphs.json`: outlines of JetBrains Mono Bold, made with `python3 scripts/glyphs.py JetBrainsMono-Bold.ttf < scripts/glyphs-jobs.json > lib/glyphs.json`, which needs [fontTools](https://github.com/fonttools/fonttools) |
| `icon.png` in each set | `rsvg-convert -w 256 -h 256 icon.svg -o icon.png`, by hand after `icon.svg` changes |
| The Thurbeen logo in the header | `brand/thurbeen/mark-light.svg` or `mark-dark.svg`, by the colour scheme of the reader |
| The browser tab icon | `brand/thurbeen/icon.svg`, which has its plate |
| The moving logo at the top of a page and beside a leading project | `src/logo/<name>-film-light.svg` and `-dark.svg`: the pictures of `mark-animated-*.svg` one under the other, twelve a second, drawn by `lib/films.mjs`, which also writes the styles that show them one at a time. The first picture is the still mark, shown when the reader asks for reduced motion. The one at the top plays once |

A repository is listed when it is public, not a fork, not archived and not hidden. Its topics
choose its group: `thurbox-mods`, then `thurbox-fleet-plugins` or `fleet`, otherwise "More
projects". To change a row, edit the description or the topics of its repository on GitHub.

`.github/workflows/pages.yml` tests and builds every pull request, and deploys on a push to
`main`, on demand and once a day. The API allows few requests without a token, so set
`GITHUB_TOKEN` when a local build falls back to the snapshot.

## The thurbox look

The pages use the class names of the thurbox website, so its files work here without an edit. The
build joins its five style sheets and `src/site.css` into `/css/site.css` and leaves out the rules
that no page uses. After `npm run thurbox`, run `npm test` and look at both pages: a class that was
renamed there loses its style here.

`src/site.js` runs before the thurbox script and stops it from starting videos. They play on a click.

## Demo videos

The build downloads each video, cuts its poster and serves both from the site; none is committed.
It needs `ffmpeg`. Downloads stay in `.cache/media`, and a video over 8 MB is served as 720p H.264.

- A listed project shows the MP4 of its latest release, or of a release tagged `media` or
  `media-…`. Attach one to a release and it appears at the next daily build.
- A leading project shows the file that `demo.file` names in `src/_data/site.json`, from whichever
  release holds it. When the video changes, check `demo.text`, which says what it shows.
- A video that cannot be downloaded or read is left out, and so are all of them when the list comes
  from the snapshot.

The fonts in `src/thurbox/assets/fonts` are under the SIL Open Font License. Their licences are in
`src/font-licences` and are served next to them.

## Upkeep

Two things need a person:

- GitHub disables the daily run after 60 days without activity in the repository. Turn it back on
  with `gh workflow enable pages.yml`.
- Run `npm run snapshot` and commit the result after a listed repository is archived or made
  private, so that a fallback cannot show it again.
