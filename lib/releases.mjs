const byDateDescending = (field) => (a, b) => Date.parse(b[field]) - Date.parse(a[field]);

const holdsMediaOnly = ({ tag }) => /^media(-|$)/.test(tag);

export const latestVersion = (releases) =>
  releases.filter((release) => !holdsMediaOnly(release)).sort(byDateDescending('publishedAt'))[0];

function newestVideo(releases) {
  return releases
    .flatMap((release) => release.videos.map((video) => ({ ...video, release })))
    .sort(byDateDescending('uploadedAt'))[0];
}

export function findDemo(releases, file) {
  if (file) {
    const named = releases.map((release) => ({ ...release, videos: release.videos.filter((video) => video.file === file) }));
    return newestVideo(named);
  }
  const latest = latestVersion(releases);
  return newestVideo(latest ? [latest] : []) ?? newestVideo(releases.filter(holdsMediaOnly));
}

const longDate = (date) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));

export function describeOrigin(name, { release, uploadedAt }, releases) {
  const media = holdsMediaOnly(release);
  const origin = media ? `Uploaded ${longDate(uploadedAt)}.` : `Shows ${release.tag}.`;
  const latest = latestVersion(releases);
  const shownSince = media ? uploadedAt : release.publishedAt;
  const isOutdated = latest && latest.tag !== release.tag && Date.parse(latest.publishedAt) > Date.parse(shownSince);
  return isOutdated ? `${origin} ${name} is now at ${latest.tag}.` : origin;
}
