declare const __APP_VERSION__: string
declare const __COMMIT__: string
declare const __BUILD_DATE__: string
declare const __RELEASE__: boolean
declare const __LATEST_NOTES__: string

declare module 'virtual:changelog' {
  const releases: import('./changelog').ChangelogRelease[]
  export default releases
}
