export const STORAGE_ASKED_KEY = 'pacg-storage-asked'
const ASK_AGAIN_MS = 7 * 24 * 60 * 60 * 1000

export type Protection = 'on' | 'off' | 'unknown'

export interface StorageStatus {
  usedBytes: number | null
  protection: Protection
}

type Manager = Partial<Pick<StorageManager, 'estimate' | 'persisted' | 'persist'>>
type Preferences = Pick<Storage, 'getItem' | 'setItem'>

const browserManager = (): Manager | undefined => navigator.storage

export async function storageStatus(manager = browserManager()): Promise<StorageStatus> {
  const [estimate, persisted] = await Promise.all([
    manager?.estimate?.().catch(() => undefined),
    manager?.persisted?.().catch(() => undefined),
  ])
  return {
    usedBytes: estimate?.usage ?? null,
    protection: persisted === undefined ? 'unknown' : persisted ? 'on' : 'off',
  }
}

export async function askForProtection(manager = browserManager()): Promise<boolean> {
  return (await manager?.persist?.().catch(() => false)) ?? false
}

export function createEditGuard(manager: () => Manager | undefined, preferences: () => Preferences, now: () => number = Date.now) {
  let handled = false
  return async () => {
    if (handled) return
    handled = true
    try {
      if (now() - Number(preferences().getItem(STORAGE_ASKED_KEY) ?? 0) < ASK_AGAIN_MS) return
      if ((await storageStatus(manager())).protection !== 'off') return
      preferences().setItem(STORAGE_ASKED_KEY, String(now()))
      await askForProtection(manager())
    } catch {}
  }
}

export const protectAfterEdit = createEditGuard(browserManager, () => localStorage)
