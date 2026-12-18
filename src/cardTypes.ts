import type { Card } from './types'

export type CardCategory = 'boon' | 'bane' | 'support' | 'other'

export type Edition = '1e' | '2e'

export interface CardTypeDef {
  id: string
  label: string
  category: CardCategory
  color: string
  aliases?: string[]
  edition?: Edition
  custom?: CustomLayout
}

export const CUSTOM_LAYOUTS = ['boon', 'bane', 'support', 'tracker'] as const

export type CustomLayout = (typeof CUSTOM_LAYOUTS)[number]

export interface CustomType {
  id: string
  label: string
  color: string
  layout: CustomLayout
}

export const CARD_TYPES: CardTypeDef[] = [
  { id: 'weapon', label: 'Weapon', category: 'boon', color: '#5d6165' },
  { id: 'spell', label: 'Spell', category: 'boon', color: '#6f2a8f' },
  { id: 'armor', label: 'Armor', category: 'boon', color: '#a8b7bf' },
  { id: 'item', label: 'Item', category: 'boon', color: '#408285' },
  { id: 'ally', label: 'Ally', category: 'boon', color: '#2d639e' },
  { id: 'blessing', label: 'Blessing', category: 'boon', color: '#00aeee' },
  { id: 'loot', label: 'Loot', category: 'boon', color: '#546979', edition: '1e' },
  { id: 'cohort', label: 'Cohort', category: 'support', color: '#a8bb3a', edition: '2e' },
  { id: 'supporter', label: 'Supporter', category: 'support', color: '#bd9631', edition: '2e' },
  { id: 'monster', label: 'Monster', category: 'bane', color: '#f37021' },
  { id: 'barrier', label: 'Barrier', category: 'bane', color: '#f1b51c' },
  { id: 'story-bane', label: 'Story Bane', category: 'bane', color: '#9a1e21', edition: '2e' },
  { id: 'henchman-proxy', label: 'Henchman Proxy', category: 'bane', color: '#9a1e21', aliases: ['henchman'], edition: '2e' },
  { id: 'villain-proxy', label: 'Villain Proxy', category: 'bane', color: '#3a1a0c', aliases: ['villain'], edition: '2e' },
  { id: 'henchman-1e', label: 'Henchman', category: 'bane', color: '#e81e26', edition: '1e' },
  { id: 'villain-1e', label: 'Villain', category: 'bane', color: '#954248', edition: '1e' },
  { id: 'scourge', label: 'Scourge', category: 'support', color: '#ce8c2c', edition: '2e' },
  { id: 'character-front', label: 'Character Front', category: 'other', color: '#378a2a', aliases: ['character'] },
  { id: 'character-skills', label: 'Character Skills', category: 'other', color: '#378a2a' },
  { id: 'character-role', label: 'Character Role', category: 'other', color: '#378a2a', aliases: ['role'] },
  { id: 'token', label: 'Token', category: 'other', color: '#9ec025', edition: '1e' },
  { id: 'token-back', label: 'Token Back', category: 'other', color: '#9ec025', edition: '1e' },
  { id: 'character-role-alt', label: 'Character Role Alt', category: 'other', color: '#378a2a', edition: '2e' },
  { id: 'character-role-alt-front', label: 'Character Role Alt Front', category: 'other', color: '#378a2a', edition: '2e' },
  { id: 'location', label: 'Location', category: 'other', color: '#867154' },
  { id: 'location-back', label: 'Location Back', category: 'other', color: '#867154', edition: '1e' },
  { id: 'scenario', label: 'Scenario', category: 'other', color: '#cd912d', edition: '1e' },
  { id: 'scenario-back', label: 'Scenario Back', category: 'other', color: '#cd912d', edition: '1e' },
  { id: 'adventure', label: 'Adventure', category: 'other', color: '#88743f', edition: '1e' },
  { id: 'adventure-back', label: 'Adventure Back', category: 'other', color: '#88743f', edition: '1e' },
  { id: 'adventure-path', label: 'Adventure Path', category: 'other', color: '#804228', edition: '1e' },
  { id: 'adventure-path-back', label: 'Adventure Path Back', category: 'other', color: '#804228', edition: '1e' },
  { id: 'wildcard', label: 'Wildcard', category: 'support', color: '#923f8c', aliases: ['wild-card'], edition: '2e' },
  { id: 'bane-roster', label: 'Bane Roster', category: 'support', color: '#923f8c', aliases: ['roster', 'story-bane-roster'], edition: '2e' },
]

let customTypes: () => CustomType[] = () => []

export function useCustomTypes(source: () => CustomType[]) {
  customTypes = source
}

export function allCardTypes(): CardTypeDef[] {
  return [...CARD_TYPES, ...customTypes().map(({ id, label, color, layout }) => ({ id, label, color, category: 'support' as const, custom: layout }))]
}

export function customTypeId(label: string): string {
  return `custom-${normalizeTypeId(label)}`
}

export function normalizeTypeId(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s_]+/g, '-')
}

export const CATEGORY_LABELS: Record<CardCategory, string> = { boon: 'Boons', bane: 'Banes', support: 'Support cards', other: 'Other' }

export function resolveTypeId(raw: string): string | null {
  const key = normalizeTypeId(raw)
  if (!key) return null
  return allCardTypes().find((t) => t.id === key || normalizeTypeId(t.label) === key || t.aliases?.includes(key))?.id ?? null
}

export function isKnownType(type: string): boolean {
  return resolveTypeId(type) !== null
}

export function getTypeDef(type: string): CardTypeDef {
  const found = allCardTypes().find((t) => t.id === resolveTypeId(type))
  if (found) return found
  return { id: normalizeTypeId(type), label: type.trim() || 'Card', category: 'other', color: '#555555' }
}

export function isInEdition(type: string, edition: Edition): boolean {
  const def = allCardTypes().find((t) => t.id === resolveTypeId(type))
  return !!def && (def.edition ?? edition) === edition
}

const FIRST_EDITION_TYPES: Record<string, string> = { 'henchman-proxy': 'henchman-1e', 'villain-proxy': 'villain-1e' }

export function importedType(type: string, edition: Edition): string {
  return edition === '1e' ? (FIRST_EDITION_TYPES[type] ?? type) : type
}

export const STORY_BANE_KINDS = ['Monster', 'Barrier'] as const
const LOOT_KINDS = ['Weapon', 'Spell', 'Armor', 'Item', 'Ally', 'Blessing']

export function typeKinds(type: string): readonly string[] {
  const { id } = getTypeDef(type)
  if (id === 'loot') return LOOT_KINDS
  return ['story-bane', 'henchman-1e', 'villain-1e'].includes(id) ? STORY_BANE_KINDS : []
}

export function cardKind(type: string, subtype: string): string {
  const value = subtype.trim()
  const kinds = typeKinds(type)
  if (!value) return getTypeDef(type).id === 'loot' ? 'Item' : (kinds[0] ?? '')
  return kinds.find((k) => k.toLowerCase() === value.toLowerCase()) ?? value
}

export function storyBaneKind(subtype: string): string {
  return cardKind('story-bane', subtype)
}

export function defaultCheckLabel(type: string): string {
  const { id, category, custom } = getTypeDef(type)
  if (custom === 'boon') return 'Check to Acquire'
  if (custom === 'bane') return 'Check to Defeat'
  if (id === 'loot') return ''
  if (category === 'boon') return 'Check to Acquire'
  if (category === 'bane' || id === 'scourge') return 'Check to Defeat'
  return ''
}

export function defaultLevel(type: string, edition: Edition = '2e'): string {
  const { id } = getTypeDef(type)
  if (edition === '1e') return id.startsWith('adventure-path') ? '' : 'B'
  return id === 'bane-roster' ? '' : '0'
}

export function levelForNewType(level: string, from: string, to: string, edition: Edition = '2e'): string {
  return level.trim() === defaultLevel(from, edition) ? defaultLevel(to, edition) : level
}

const FIRST_EDITION_LANDSCAPE = ['character-front', 'character-skills', 'character-role']

export function isLandscape(type: string, edition: Edition = '2e'): boolean {
  const { id, custom } = getTypeDef(type)
  return id === 'bane-roster' || custom === 'tracker' || (edition === '1e' && FIRST_EDITION_LANDSCAPE.includes(id))
}

const ART_ON_PAPER_TYPES = new Set(['weapon', 'armor', 'item'])

export function artOnPaperDefault(type: string): boolean {
  return ART_ON_PAPER_TYPES.has(getTypeDef(type).id)
}

export function isArtOnPaper(card: Card): boolean {
  return card.artOnPaper ?? artOnPaperDefault(card.type)
}

export function cardColor(card: Card): string {
  return getTypeDef(card.type).color
}

export function mergeCustomTypes(kept: CustomType[] = [], incoming: CustomType[] = []): CustomType[] {
  const ids = new Set(kept.map((t) => t.id))
  return [...kept, ...incoming.filter((t) => !ids.has(t.id))]
}
