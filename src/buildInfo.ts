export const buildInfo = {
  version: __APP_VERSION__,
  commit: __COMMIT__,
  builtAt: __BUILD_DATE__,
  release: __RELEASE__,
  latestNotes: __LATEST_NOTES__,
}

export const versionLabel = buildInfo.release ? `v${buildInfo.version}` : `v${buildInfo.version}-dev`

export const fullVersion = `${buildInfo.version}+${buildInfo.commit}`

export function formatBuildDate(iso: string) {
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`
}
