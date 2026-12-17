import type { Card, TraitNote } from './types'
import { splitTraits } from './cards'

export interface TraitEntry extends TraitNote {
  cards: number
}

export function cleanTraitName(name: string): string {
  return name.replace(/[;,|\s]+/g, ' ').trim()
}

export function traitKey(name: string): string {
  return cleanTraitName(name).toLowerCase()
}

export function parseTraitNotes(value: unknown): TraitNote[] {
  if (!Array.isArray(value)) return []
  const notes = value
    .filter((v): v is Record<string, unknown> => !!v && typeof v === 'object')
    .map((v) => ({ name: typeof v.name === 'string' ? cleanTraitName(v.name) : '', note: typeof v.note === 'string' ? v.note : '' }))
  return mergeTraitNotes([], notes)
}

export function mergeTraitNotes(into: TraitNote[], added: TraitNote[]): TraitNote[] {
  const merged = new Map(into.map((t) => [traitKey(t.name), { ...t }]))
  for (const { name, note } of added) {
    const key = traitKey(name)
    if (!key) continue
    const known = merged.get(key)
    if (!known) merged.set(key, { name, note })
    else if (!known.note.trim()) known.note = note
  }
  return [...merged.values()]
}

export function listTraits(dictionary: TraitNote[], cards: Pick<Card, 'traits'>[]): TraitEntry[] {
  const entries = new Map<string, TraitEntry>(dictionary.map((t) => [traitKey(t.name), { name: t.name, note: t.note, cards: 0 }]))
  for (const card of cards) {
    const counted = new Set<string>()
    for (const name of card.traits) {
      const key = traitKey(name)
      if (!key || counted.has(key)) continue
      counted.add(key)
      const entry = entries.get(key)
      if (entry) entry.cards++
      else entries.set(key, { name, note: '', cards: 1 })
    }
  }
  return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function suggestTraits(entries: TraitEntry[], query: string, onCard: string[]): TraitEntry[] {
  const q = traitKey(query)
  const taken = new Set(onCard.map(traitKey))
  const rank = (name: string) => {
    const key = traitKey(name)
    return key === q ? 0 : key.startsWith(q) ? 1 : 2
  }
  return entries.filter((t) => !taken.has(traitKey(t.name)) && traitKey(t.name).includes(q)).sort((a, b) => rank(a.name) - rank(b.name))
}

export function addTraits(onCard: string[], text: string, entries: TraitNote[]): string[] {
  const next = [...onCard]
  for (const raw of splitTraits(text)) {
    const name = cleanTraitName(raw)
    const key = traitKey(name)
    if (!key || next.some((t) => traitKey(t) === key)) continue
    next.push(entries.find((t) => traitKey(t.name) === key)?.name ?? name)
  }
  return next
}

export function renameOnCard(onCard: string[], from: string, to: string): string[] {
  const oldKey = traitKey(from)
  const newKey = traitKey(to)
  if (!onCard.some((t) => traitKey(t) === oldKey)) return onCard
  const seen = new Set<string>()
  return onCard
    .map((t) => ([oldKey, newKey].includes(traitKey(t)) ? to : t))
    .filter((t) => {
      const key = traitKey(t)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

export function renameInDictionary(dictionary: TraitNote[], from: string, to: string): TraitNote[] {
  const keys = [traitKey(to), traitKey(from)]
  const notes = [...new Set(keys)].flatMap((key) => dictionary.filter((t) => traitKey(t.name) === key).map((t) => t.note.trim())).filter(Boolean)
  return [...dictionary.filter((t) => !keys.includes(traitKey(t.name))), { name: to, note: [...new Set(notes)].join('\n') }]
}
