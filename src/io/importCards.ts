import type { Card } from '../types'

export interface ImportResult {
  cards: Card[]
  images: Record<string, string>
  ids: Map<string, string>
}

export function withFreeIds(cards: Card[], taken: Iterable<string>, makeId: () => string): { cards: Card[]; ids: Map<string, string> } {
  const used = new Set(taken)
  const ids = new Map<string, string>()
  const renamed = cards.map((card) => {
    const id = used.has(card.id) ? makeId() : card.id
    used.add(id)
    if (!ids.has(card.id)) ids.set(card.id, id)
    return { ...card, id }
  })
  return { cards: renamed.map((c) => ({ ...c, back: ids.get(c.back) ?? c.back })), ids }
}

function libraryKey(ref: string, library: Record<string, string>): string | null {
  if (!ref) return null
  if (library[ref]) return ref
  const base = ref.split(/[\\/]/).pop() ?? ref
  return library[base] ? base : null
}

function freeName(name: string, taken: Record<string, string>): string {
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  let n = 2
  while (taken[`${stem}-${n}${ext}`]) n++
  return `${stem}-${n}${ext}`
}

export function importCards(
  picked: Card[],
  sourceImages: Record<string, string>,
  targetImages: Record<string, string>,
  makeId: () => string,
): ImportResult {
  const added: Record<string, string> = {}
  const renamed = new Map<string, string>()

  const bring = (ref: string): string => {
    const key = libraryKey(ref, sourceImages)
    if (!key) return ref
    if (renamed.has(key)) return renamed.get(key)!
    const data = sourceImages[key]
    const all = { ...targetImages, ...added }
    const same = all[key] === data ? key : Object.keys(all).find((k) => all[k] === data)
    const name = same ?? (all[key] ? freeName(key, all) : key)
    if (!all[name]) added[name] = data
    renamed.set(key, name)
    return name
  }

  const ids = new Map(picked.map((c) => [c.id, makeId()]))
  const cards = picked.map((c) => ({
    ...structuredClone(c),
    id: ids.get(c.id)!,
    back: ids.get(c.back) ?? '',
    image: bring(c.image),
    setIcon: bring(c.setIcon),
  }))
  return { cards, images: added, ids }
}
