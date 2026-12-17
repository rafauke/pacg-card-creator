import { normalizeTypeId, resolveTypeId } from '../cardTypes'

export interface CardInfo {
  id: string
  name: string
  type: string
}

export type CardIndex = Map<string, CardInfo[]>

export type CardMentionStatus = 'ok' | 'missing' | 'ambiguous'

export interface CardMention {
  name: string
  type: string
  status: CardMentionStatus
  matches: CardInfo[]
}

export const CARD_LINK = /<<([^<>|\n]+?)(?:\|([^<>\n]+?))?>>/g

const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()
const typeKey = (type: string) => resolveTypeId(type) ?? normalizeTypeId(type)

export function cardIndex(cards: CardInfo[]): CardIndex {
  const index: CardIndex = new Map()
  for (const card of cards) {
    if (!card.name.trim()) continue
    const key = nameKey(card.name)
    index.set(key, [...(index.get(key) ?? []), { id: card.id, name: card.name, type: card.type }])
  }
  return index
}

export function findCards(index: CardIndex, name: string, type = ''): CardMention {
  const byName = index.get(nameKey(name)) ?? []
  const wanted = type.trim() ? typeKey(type) : ''
  const matches = wanted ? byName.filter((c) => typeKey(c.type) === wanted) : byName
  const unique = new Map(matches.map((c) => [typeKey(c.type), c]))
  const status: CardMentionStatus = !matches.length ? 'missing' : unique.size > 1 ? 'ambiguous' : 'ok'
  return { name: name.trim(), type: type.trim(), status, matches }
}

export function mentionKey(name: string, type = ''): string {
  return `${nameKey(name)}|${type.trim() ? typeKey(type) : ''}`
}

export function cardMentions(text: string): { name: string; type: string }[] {
  const seen = new Map<string, { name: string; type: string }>()
  for (const m of text.matchAll(CARD_LINK)) {
    const key = mentionKey(m[1], m[2])
    if (!seen.has(key)) seen.set(key, { name: m[1].trim(), type: (m[2] ?? '').trim() })
  }
  return [...seen.values()]
}
