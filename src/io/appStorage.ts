import { createStore, del as idbDel, delMany as idbDelMany, promisifyRequest, set as idbSet, setMany as idbSetMany } from 'idb-keyval'
import { isAppKey } from '../reset'

export { get, keys } from 'idb-keyval'

let replacing: Promise<void> | undefined

async function whenNotReplacing(write: () => Promise<void>): Promise<void> {
  if (replacing) await replacing
  return write()
}

export const set = (key: string, value: unknown) => whenNotReplacing(() => idbSet(key, value))
export const setMany = (entries: [string, unknown][]) => whenNotReplacing(() => idbSetMany(entries))
export const del = (key: string) => whenNotReplacing(() => idbDel(key))
export const delMany = (names: string[]) => whenNotReplacing(() => idbDelMany(names))

async function swapRecords(records: [string, unknown][]): Promise<void> {
  const kept = new Set(records.map(([key]) => key))
  await createStore('keyval-store', 'keyval')('readwrite', async (store) => {
    try {
      const existing = await promisifyRequest(store.getAllKeys())
      for (const [key, value] of records) store.put(value, key)
      for (const key of existing) if (isAppKey(key) && !kept.has(key)) store.delete(key)
    } catch (error) {
      store.transaction.abort()
      throw error
    }
    await promisifyRequest(store.transaction)
  })
}

export async function replaceEverything(records: [string, unknown][], thenReload: () => void): Promise<void> {
  let release!: () => void
  replacing = new Promise((resolve) => (release = resolve))
  try {
    await swapRecords(records)
  } catch (error) {
    replacing = undefined
    release()
    throw error
  }
  thenReload()
}
