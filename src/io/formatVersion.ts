export class NewerVersionError extends Error {}

export const isNewerVersion = (version: unknown, supported: number) => Number(version) > supported

export function refuseNewerVersion(version: unknown, supported: number) {
  if (isNewerVersion(version, supported)) throw new NewerVersionError(`made by a newer version of the app (format ${version}, this app reads up to ${supported})`)
}
