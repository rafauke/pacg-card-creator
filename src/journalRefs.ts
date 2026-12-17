import type { Card } from './types'
import { markMissing } from './render/richText'
import { KEYWORD, keywordKey, keywordMap } from './storybook/journal'

const REF = /\[\[([\w-]+)\]\]/g
const RICH_KEYS = new Set(['powers', 'flavor', 'atLocation', 'toClose', 'whenClosed', 'reward', 'hour', 'text'])

export interface CardJournal {
  numbers?: Record<string, number>
  keywords?: string[]
}

function collect(card: Card, pattern: RegExp): string[] {
  const names = new Set<string>()
  const walk = (value: unknown) => {
    if (typeof value === 'string') for (const m of value.matchAll(pattern)) names.add(m[1].trim())
    else if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') Object.values(value).forEach(walk)
  }
  walk(card)
  return [...names]
}

export function cardRefNames(card: Card): string[] {
  return collect(card, REF)
}

export function missingCardRefs(card: Card, numbers: Record<string, number> | undefined): string[] {
  return cardRefNames(card).filter((name) => numbers?.[name] === undefined)
}

export function missingCardKeywords(card: Card, keywords: string[] | undefined): string[] {
  const known = new Set((keywords ?? []).map(keywordKey))
  return collect(card, KEYWORD).filter((name) => !known.has(keywordKey(name)))
}

export function resolveCardRefs(card: Card, journal: CardJournal | undefined): Card {
  const numbers = journal?.numbers
  const keywords = keywordMap(journal?.keywords ?? [])
  const unknown = (name: string, rich: boolean) => (rich ? markMissing(`${name}?`) : `${name}?`)
  const swap = (text: string, rich: boolean) =>
    text
      .replace(REF, (_, name: string) => {
        const n = numbers?.[name]
        if (n === undefined) return unknown(name, rich)
        return rich ? `**${n}**` : String(n)
      })
      .replace(KEYWORD, (_, name: string) => {
        const known = keywords.get(keywordKey(name))
        if (known === undefined) return unknown(name.trim(), rich)
        return rich ? `**${known.toUpperCase()}**` : known.toUpperCase()
      })
  const walk = (value: unknown, key: string): unknown => {
    if (typeof value === 'string') return value.includes('[[') || value.includes('{{') ? swap(value, RICH_KEYS.has(key)) : value
    if (Array.isArray(value)) return value.map((v) => walk(v, key))
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, k)]))
    return value
  }
  return walk(card, '') as Card
}

export function resolveCardsRefs(cards: Card[], journal: CardJournal | undefined): Card[] {
  return cards.map((card) => resolveCardRefs(card, journal))
}
