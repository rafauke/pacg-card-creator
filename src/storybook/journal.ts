export const ENTRY_OPEN = /^:::\s*(entry|section)\b\s*(.*)$/i
const ENTRY_ID = /^[\w-]+$/
const FIXED = /^\d+$/

export function entryNames(markdown: string): string[] {
  const names: string[] = []
  for (const line of markdown.split('\n')) {
    const m = line.trim().match(ENTRY_OPEN)
    const id = m?.[2].trim().split(/\s+/)[0] ?? ''
    if (m && ENTRY_ID.test(id) && !names.includes(id)) names.push(id)
  }
  return names
}

function lockedNumbers(names: string[], previous: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {}
  const used = new Set<number>()
  for (const name of names) {
    if (!FIXED.test(name)) continue
    out[name] = Number(name)
    used.add(out[name])
  }
  for (const name of names) {
    const p = previous[name]
    if (FIXED.test(name) || !Number.isInteger(p) || p < 1 || used.has(p)) continue
    out[name] = p
    used.add(p)
  }
  let next = Math.max(0, ...used) + 1
  for (const name of names) {
    if (name in out) continue
    while (used.has(next)) next++
    out[name] = next
    used.add(next)
  }
  return out
}

export function numberEntries(names: string[], previous: Record<string, number>, rng: () => number = Math.random, locked = false): Record<string, number> {
  if (locked) return lockedNumbers(names, previous)
  const fixed = names.filter((n) => FIXED.test(n))
  const range = Math.max(names.length, 0, ...fixed.map(Number))
  const out: Record<string, number> = {}
  const owner = new Map<number, string>()
  const take = (name: string, n: number) => {
    out[name] = n
    owner.set(n, name)
  }
  const pick = <T>(list: T[]) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]
  const open = () => Array.from({ length: range }, (_, i) => i + 1).filter((n) => !owner.has(n))
  for (const name of fixed) take(name, Number(name))
  const pending: string[] = []
  for (const name of names) {
    if (FIXED.test(name)) continue
    const p = previous[name]
    if (Number.isInteger(p) && p >= 1 && p <= range && !owner.has(p)) take(name, p)
    else pending.push(name)
  }
  const fixedNumbers = new Set(fixed.map(Number))
  for (const name of pending) {
    if (previous[name] !== undefined) {
      take(name, pick(open()))
      continue
    }
    const spots = Array.from({ length: range }, (_, i) => i + 1).filter((n) => !fixedNumbers.has(n))
    const spot = pick(spots)
    const displaced = owner.get(spot)
    if (displaced !== undefined) {
      owner.delete(spot)
      take(displaced, pick(open().filter((n) => n !== spot)))
    }
    take(name, spot)
  }
  return out
}

export function sameNumbers(a: Record<string, number>, b: Record<string, number>): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k])
}

export function paginate<T>(items: T[], fits: (page: T[]) => boolean): T[][] {
  const pages: T[][] = []
  let current: T[] = []
  for (const item of items) {
    const trial = [...current, item]
    if (!current.length || fits(trial)) current = trial
    else {
      pages.push(current)
      current = [item]
    }
  }
  if (current.length) pages.push(current)
  return pages
}

export const KEYWORDS_OPEN = /^:::\s*keywords\s*$/i
export const KEYWORD = /\{\{([^{}\n]+)\}\}/g

export function keywordKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function parseKeywords(markdown: string): string[] {
  const out = new Map<string, string>()
  let inside = false
  for (const raw of markdown.split('\n')) {
    const line = raw.trim()
    if (!inside) {
      inside = KEYWORDS_OPEN.test(line)
      continue
    }
    if (/^:::\s*$/.test(line)) {
      inside = false
      continue
    }
    const name = line.replace(/^[-*]\s+/, '').trim()
    if (name && !out.has(keywordKey(name))) out.set(keywordKey(name), name)
  }
  return [...out.values()].sort((a, b) => a.localeCompare(b))
}

export function keywordMap(names: string[]): Map<string, string> {
  return new Map(names.map((n) => [keywordKey(n), n]))
}
