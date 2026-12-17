import type { Card, DeckList } from './types'
import type { Edition } from './cardTypes'

export const DECK_TYPES = ['monster', 'barrier', 'weapon', 'spell', 'armor', 'item', 'ally', 'blessing'] as const
export const DECK_SIZES = ['S', 'M', 'L'] as const

export const LOCATION_SECTIONS = [
  { key: 'atLocation', heading: 'At This Location' },
  { key: 'toClose', heading: 'To Close or To Guard' },
  { key: 'whenClosed', heading: 'When Closed' },
] as const

export const FIRST_EDITION_LOCATION_SECTIONS = [
  { key: 'atLocation', heading: 'At This Location' },
  { key: 'toClose', heading: 'When Closing' },
  { key: 'whenClosed', heading: 'When Permanently Closed' },
] as const

export function locationSections(type: string, edition: Edition) {
  if (edition === '2e') return LOCATION_SECTIONS
  return FIRST_EDITION_LOCATION_SECTIONS.filter((s) => type !== 'location-back' || s.key !== 'toClose')
}

export type LocationSectionKey = (typeof LOCATION_SECTIONS)[number]['key']

export function emptyDeck(): DeckList {
  return Object.fromEntries(DECK_TYPES.map((t) => [t, ['', '', '']])) as DeckList
}

export function parseDeckList(raw: unknown): DeckList {
  const deck = emptyDeck()
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const t of DECK_TYPES) {
      const v = (raw as Record<string, unknown>)[t]
      if (Array.isArray(v)) deck[t] = [0, 1, 2].map((i) => String(v[i] ?? '').trim())
    }
    return deck
  }
  for (const entry of String(raw ?? '').split(/[;\n]/)) {
    const m = entry.trim().match(/^([a-z]+)[\s:]+(.*)$/i)
    if (!m) continue
    const type = m[1].toLowerCase() as (typeof DECK_TYPES)[number]
    if (!DECK_TYPES.includes(type)) continue
    const values = m[2].split(/[\s/]+/).filter(Boolean)
    deck[type] = [0, 1, 2].map((i) => values[i] ?? '')
  }
  return deck
}

export function formatDeckList(deck: DeckList): string {
  return DECK_TYPES.filter((t) => deck[t].some(Boolean))
    .map((t) => `${t[0].toUpperCase()}${t.slice(1)} ${(deck[t][1] || deck[t][2] ? deck[t] : [deck[t][0]]).map((v) => v || '0').join('/')}`)
    .join('; ')
}

export function deckTotals(deck: DeckList): number[] {
  return DECK_SIZES.map((_, i) => DECK_TYPES.reduce((total, t) => total + (Number.parseInt(deck[t][i], 10) || 0), 0))
}

const SECTION_HEADING = /^#\s*(at this location|when closing|to close(?: or to guard)?|when (?:permanently )?closed)\s*:?\s*$/i

export function splitLocationSections(powers: string): Partial<Record<LocationSectionKey, string>> | null {
  const lines = powers.split('\n')
  if (!lines.some((l) => SECTION_HEADING.test(l.trim()))) return null
  const out: Record<LocationSectionKey, string[]> = { atLocation: [], toClose: [], whenClosed: [] }
  let current: LocationSectionKey = 'atLocation'
  for (const line of lines) {
    const m = line.trim().match(SECTION_HEADING)
    if (m) {
      const h = m[1].toLowerCase()
      current = h.startsWith('at') ? 'atLocation' : h.startsWith('to') || h === 'when closing' ? 'toClose' : 'whenClosed'
      continue
    }
    out[current].push(line)
  }
  const trim = (l: string[]) => l.join('\n').trim()
  return { atLocation: trim(out.atLocation), toClose: trim(out.toClose), whenClosed: trim(out.whenClosed) }
}

export function migrateLocationPowers(card: Card): Card {
  if (card.type !== 'location' || card.atLocation || card.toClose || card.whenClosed) return card
  const sections = splitLocationSections(card.powers)
  if (!sections) return card
  return { ...card, ...sections, powers: '' }
}

export function singleCountDeck(deck: DeckList): DeckList {
  if (!DECK_TYPES.some((t) => Number.parseInt(deck[t][1], 10) > 0)) return deck
  return Object.fromEntries(DECK_TYPES.map((t) => [t, [deck[t][1], '', '']])) as DeckList
}
