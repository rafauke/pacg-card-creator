import type { Card } from './types'
import { getTypeDef } from './cardTypes'

export const TYPE_ORDER: string[][] = [
  ['monster'],
  ['barrier'],
  ['weapon'],
  ['spell'],
  ['armor'],
  ['item'],
  ['ally'],
  ['blessing'],
  ['loot'],
  ['adventure-path'],
  ['adventure-path-back'],
  ['adventure'],
  ['adventure-back'],
  ['scenario'],
  ['scenario-back'],
  ['location'],
  ['location-back'],
  ['story-bane'],
  ['henchman-proxy'],
  ['villain-proxy'],
  ['henchman-1e'],
  ['villain-1e'],
  ['character-front', 'character-skills', 'character-role', 'token', 'token-back', 'character-role-alt-front', 'character-role-alt', 'cohort'],
  ['supporter'],
  ['scourge'],
  ['wildcard'],
  ['bane-roster'],
]

export type SortMode = 'type' | 'type-level-name' | 'name' | 'reverse'

export const SORT_MODES: { id: SortMode; label: string }[] = [
  { id: 'type', label: 'By type (keep order inside a type)' },
  { id: 'type-level-name', label: 'By type, then level, then name' },
  { id: 'name', label: 'By name' },
  { id: 'reverse', label: 'Reverse' },
]

function rankOf(type: string): [number, number] {
  const id = getTypeDef(type).id
  const group = TYPE_ORDER.findIndex((g) => g.includes(id))
  return group < 0 ? [TYPE_ORDER.length, 0] : [group, TYPE_ORDER[group].indexOf(id)]
}

export function typeRank(type: string): number {
  return rankOf(type)[0]
}

function levelValue(level: string): number {
  const n = parseInt(level.replace(/^\D+/, ''), 10)
  return Number.isNaN(n) ? -1 : n
}

const byName = (a: Card, b: Card) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })

export function sortCards(cards: Card[], mode: SortMode): Card[] {
  if (mode === 'reverse') return [...cards].reverse()
  if (mode === 'name') return [...cards].sort(byName)
  return [...cards].sort((a, b) => {
    const [groupA, inGroupA] = rankOf(a.type)
    const [groupB, inGroupB] = rankOf(b.type)
    if (groupA !== groupB || mode === 'type') return groupA - groupB
    const level = TYPE_ORDER[groupA]?.length > 1 ? 0 : levelValue(a.level) - levelValue(b.level)
    return level || byName(a, b) || inGroupA - inGroupB
  })
}

export function moveToIndex<T>(items: T[], from: number, to: number): T[] {
  const result = [...items]
  if (from < 0 || from >= items.length) return result
  const target = Math.max(0, Math.min(items.length - 1, to))
  const [item] = result.splice(from, 1)
  result.splice(target, 0, item)
  return result
}
