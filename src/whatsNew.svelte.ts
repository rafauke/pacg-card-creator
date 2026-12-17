import { buildInfo } from './buildInfo'
import { isNewerThanSeen } from './changelog'

const LAST_SEEN_KEY = 'pacg-last-seen-version'
const WELCOME_KEY = 'pacg-welcome-accepted'
const VERSION_BEFORE_CHANGELOG = '0.2.0'

function readLastSeen() {
  try {
    const stored = localStorage.getItem(LAST_SEEN_KEY)
    if (stored) return stored
    if (localStorage.getItem(WELCOME_KEY)) return VERSION_BEFORE_CHANGELOG
    localStorage.setItem(LAST_SEEN_KEY, buildInfo.version)
  } catch {}
  return buildInfo.version
}

const seenBefore = readLastSeen()

export const whatsNew = $state({
  seenBefore,
  unseen: !!buildInfo.latestNotes && isNewerThanSeen(buildInfo.latestNotes, seenBefore),
})

export function isNewRelease(version: string) {
  if (version === 'Unreleased') return false
  return isNewerThanSeen(version, whatsNew.seenBefore)
}

export function markSeen() {
  whatsNew.unseen = false
  try {
    localStorage.setItem(LAST_SEEN_KEY, buildInfo.version)
  } catch {}
}
