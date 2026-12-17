import type { CharacterDeck } from './types'

export const CHARACTER_DECK_TYPES = ['weapon', 'spell', 'armor', 'item', 'ally', 'blessing'] as const

export type CharacterDeckType = (typeof CHARACTER_DECK_TYPES)[number]

export function emptyCharacterDeck(): CharacterDeck {
  return Object.fromEntries(CHARACTER_DECK_TYPES.map((t) => [t, ''])) as CharacterDeck
}

export function deckCounts(value: string): string[] {
  return value.split(/[\s,/]+/).filter(Boolean)
}

export function parseHandSize(raw: string): { count: string; feats: string[] } {
  const [count = '', ...feats] = /\[ ?\]/.test(raw) ? raw.split(/\[ ?\]/).map((part) => part.trim()) : deckCounts(raw)
  return { count, feats: feats.filter(Boolean) }
}

export function parseCharacterDeck(raw: unknown): CharacterDeck {
  const deck = emptyCharacterDeck()
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const t of CHARACTER_DECK_TYPES) {
      const v = (raw as Record<string, unknown>)[t]
      deck[t] = deckCounts(Array.isArray(v) ? v.join(' ') : String(v ?? '')).join(' ')
    }
    return deck
  }
  for (const entry of String(raw ?? '').split(/[;\n]/)) {
    const m = entry.trim().match(/^([a-z]+)[\s:]+(.*)$/i)
    if (!m) continue
    const type = m[1].toLowerCase() as CharacterDeckType
    if (CHARACTER_DECK_TYPES.includes(type)) deck[type] = deckCounts(m[2]).join(' ')
  }
  return deck
}

export function parseCohort(cohort: unknown, characterDeck: unknown): string {
  return String(cohort || (characterDeck as { cohort?: unknown } | null | undefined)?.cohort || '')
}

export function formatCharacterDeck(deck: CharacterDeck): string {
  return CHARACTER_DECK_TYPES.filter((t) => deck[t].trim())
    .map((t) => `${t[0].toUpperCase()}${t.slice(1)} ${deckCounts(deck[t]).join(' ')}`)
    .join('; ')
}

export const ATTRIBUTES = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'] as const

export interface AttributeSkills {
  die: string
  feats: string[]
  skills: string[]
}

export function parseSkills(text: string): AttributeSkills[] {
  const groups = ATTRIBUTES.map((): AttributeSkills => ({ die: '', feats: [], skills: [] }))
  let current = -1
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const [first, ...rest] = line.split(/\s+/)
    const attribute = ATTRIBUTES.indexOf(first.toLowerCase() as (typeof ATTRIBUTES)[number])
    if (attribute >= 0 && !line.includes(':')) {
      current = attribute
      const die = rest.find((t) => /^d\d+$/i.test(t)) ?? ''
      groups[attribute].die = die.toLowerCase()
      groups[attribute].feats = rest.filter((t) => t !== die)
    } else if (current >= 0) {
      groups[current].skills.push(line)
    }
  }
  return groups
}
