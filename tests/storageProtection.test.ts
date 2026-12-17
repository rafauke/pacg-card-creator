import { describe, expect, it, vi } from 'vitest'
import { askForProtection, createEditGuard, storageStatus } from '../src/io/storageProtection'

const DAY = 24 * 60 * 60 * 1000

function browser(persisted: boolean, grants: boolean) {
  let on = persisted
  return {
    estimate: async () => ({ usage: 5_000_000, quota: 1 }),
    persisted: async () => on,
    persist: vi.fn(async () => (on = on || grants)),
  }
}

function preferences() {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('storage status', () => {
  it('tells use and protection', async () => {
    expect(await storageStatus(browser(true, true))).toEqual({ usedBytes: 5_000_000, protection: 'on' })
    expect((await storageStatus(browser(false, true))).protection).toBe('off')
  })

  it('copes with browsers that lack or refuse the calls', async () => {
    expect(await storageStatus({})).toEqual({ usedBytes: null, protection: 'unknown' })
    const broken = async () => {
      throw new Error('no')
    }
    expect(await storageStatus({ estimate: broken, persisted: broken })).toEqual({ usedBytes: null, protection: 'unknown' })
    expect(await askForProtection({})).toBe(false)
    expect(await askForProtection({ persist: broken })).toBe(false)
  })
})

describe('asking after an edit', () => {
  it('asks once per visit, and again a week after a no', async () => {
    const manager = browser(false, false)
    const saved = preferences()
    let time = 100 * DAY
    const visit = () => createEditGuard(() => manager, () => saved, () => time)
    const first = visit()
    await first()
    await first()
    expect(manager.persist).toHaveBeenCalledTimes(1)
    time += 6 * DAY
    await visit()()
    expect(manager.persist).toHaveBeenCalledTimes(1)
    time += 2 * DAY
    await visit()()
    expect(manager.persist).toHaveBeenCalledTimes(2)
  })

  it('does not ask when the storage is already protected', async () => {
    const manager = browser(true, true)
    await createEditGuard(() => manager, preferences)()
    expect(manager.persist).not.toHaveBeenCalled()
  })

  it('never breaks editing when preferences are blocked', async () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    await expect(createEditGuard(() => browser(false, true), blocked)()).resolves.toBeUndefined()
  })
})
