import { delMany, keys } from 'idb-keyval'

const APP_KEY_PREFIX = 'pacg'
const RESET_FLAG = 'pacg-reset-pending'

export const isAppKey = (key: unknown): key is string => typeof key === 'string' && key.startsWith(APP_KEY_PREFIX)

export function clearAppPreferences(storage: Storage) {
  const names = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(isAppKey)
  for (const name of names) storage.removeItem(name)
}

export function resetApp() {
  sessionStorage.setItem(RESET_FLAG, '1')
  clearAppPreferences(localStorage)
  history.replaceState(null, '', location.pathname)
  location.reload()
}

export async function finishPendingReset(): Promise<'none' | 'done' | 'failed'> {
  try {
    if (!sessionStorage.getItem(RESET_FLAG)) return 'none'
    sessionStorage.removeItem(RESET_FLAG)
    await delMany((await keys()).filter(isAppKey))
    return 'done'
  } catch {
    return 'failed'
  }
}
