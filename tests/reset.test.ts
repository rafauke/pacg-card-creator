import { describe, expect, it } from 'vitest'
import { clearAppPreferences, isAppKey } from '../src/reset'
import { CURRENT_SET_KEY, DEMO_SEEDED_KEY, LEGACY_PROJECT_KEY, SET_INDEX_KEY } from '../src/io/sets'
import { IMAGE_SPACES } from '../src/io/imageStore'
import { JOURNAL_KEYS, STORYBOOK_KEYS } from '../src/storybook/store'

function memoryStorage(initial: Record<string, string>): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
  }
}

describe('reset', () => {
  it('covers every key the app stores its work under', () => {
    const stored = [SET_INDEX_KEY, CURRENT_SET_KEY, DEMO_SEEDED_KEY, LEGACY_PROJECT_KEY, ...Object.values(STORYBOOK_KEYS), ...Object.values(JOURNAL_KEYS), ...Object.values(IMAGE_SPACES).map((space) => space.key)]
    expect(stored.filter((k) => !isAppKey(k))).toEqual([])
  })

  it('clears all app preferences and leaves other keys alone', () => {
    const storage = memoryStorage({ 'pacg-mode': 'journal', 'pacg-welcome-accepted': '2', 'pacg-keywords:1': '[]', other: 'x' })
    clearAppPreferences(storage)
    expect(storage.length).toBe(1)
    expect(storage.getItem('other')).toBe('x')
  })
})
