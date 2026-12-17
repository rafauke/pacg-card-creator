import type { Card } from './types'
import { getTypeDef } from './cardTypes'

export type LinkKind = 'character' | 'alt-role'

const KIND_OF_TYPE: Record<string, LinkKind> = {
  'character-front': 'character',
  'character-skills': 'character',
  'character-role': 'character',
  token: 'character',
  'token-back': 'character',
  'character-role-alt-front': 'alt-role',
  'character-role-alt': 'alt-role',
}

const MEMBER_ORDER = ['character-front', 'character-skills', 'character-role', 'token', 'token-back', 'character-role-alt-front', 'character-role-alt']

export const KIND_NOUN: Record<LinkKind, string> = { character: 'character', 'alt-role': 'alt role' }

export type SyncedField = 'name' | 'level'

const SYNCED: Record<LinkKind, SyncedField[]> = { character: ['name', 'level'], 'alt-role': ['name'] }

export interface LinkGroup {
  id: string
  kind: LinkKind
  name: string
  cards: Card[]
}

export interface CharacterGroup extends LinkGroup {
  front?: Card
  skills?: Card
  altFront?: Card
  tokenBack?: Card
  roles: Card[]
}

export function linkKind(card: Pick<Card, 'type'>): LinkKind | null {
  return KIND_OF_TYPE[getTypeDef(card.type).id] ?? null
}

export function isLinkable(card: Pick<Card, 'type'>): boolean {
  return linkKind(card) !== null
}

export function syncedFields(kind: LinkKind): SyncedField[] {
  return SYNCED[kind]
}

function memberRank(card: Card): number {
  return MEMBER_ORDER.indexOf(getTypeDef(card.type).id)
}

export function groupMembers(cards: Card[], groupId: string): Card[] {
  const members = cards.filter((c) => c.character === groupId && isLinkable(c))
  return members.map((c, i) => ({ c, i })).sort((a, b) => memberRank(a.c) - memberRank(b.c) || a.i - b.i).map(({ c }) => c)
}

export function linkGroups(cards: Card[]): LinkGroup[] {
  const groups = new Map<string, LinkGroup>()
  for (const card of cards) {
    const kind = linkKind(card)
    if (!card.character || !kind) continue
    let group = groups.get(card.character)
    if (!group) {
      group = { id: card.character, kind, name: card.name, cards: [] }
      groups.set(card.character, group)
    }
    group.cards.push(card)
  }
  for (const group of groups.values()) group.name = groupMembers(group.cards, group.id)[0].name
  return [...groups.values()]
}

export function sheetGroups(cards: Card[]): CharacterGroup[] {
  return linkGroups(cards).map((g) => {
    const members = groupMembers(g.cards, g.id)
    const group: CharacterGroup = { ...g, cards: members, roles: [] }
    for (const card of members) {
      const type = getTypeDef(card.type).id
      if (type === 'character-front') group.front ??= card
      else if (type === 'character-skills') group.skills ??= card
      else if (type === 'character-role-alt-front') group.altFront ??= card
      else if (type === 'token-back') group.tokenBack ??= card
      else if (type !== 'token') group.roles.push(card)
    }
    return group
  })
}

export function characterGroups(cards: Card[]): CharacterGroup[] {
  return sheetGroups(cards).filter((g) => g.kind === 'character')
}

export function linkedCards(cards: Card[], card: Card): Card[] {
  const kind = linkKind(card)
  if (!card.character || !kind) return []
  return cards.filter((c) => c.id !== card.id && c.character === card.character && linkKind(c) === kind)
}

export function setLinkedField(cards: Card[], card: Card, field: SyncedField, value: string) {
  card[field] = value
  const kind = linkKind(card)
  if (!kind || !SYNCED[kind].includes(field)) return
  for (const other of linkedCards(cards, card)) other[field] = value
}

export function joinCharacter(cards: Card[], card: Card, groupId: string) {
  card.character = groupId
  const kind = linkKind(card)
  const [anchor] = linkedCards(cards, card)
  if (!anchor || !kind) return
  for (const field of SYNCED[kind]) card[field] = anchor[field]
}

function nameKey(card: Card): string {
  return `${linkKind(card)}\n${card.name.trim().toLowerCase()}`
}

export function unlinkedNamesakes(cards: Card[], card: Card): Card[] {
  if (!isLinkable(card)) return []
  const key = nameKey(card)
  return cards.filter((c) => c.id !== card.id && !c.character && isLinkable(c) && nameKey(c) === key)
}

export function linkCharactersByName(cards: Card[], makeId: () => string, only?: Set<string>): Card[] {
  const byName = new Map<string, Card[]>()
  for (const card of cards) {
    if (card.character || !isLinkable(card)) continue
    const key = nameKey(card)
    if (only && !only.has(key)) continue
    byName.set(key, [...(byName.get(key) ?? []), card])
  }
  for (const group of byName.values()) {
    if (group.length < 2) continue
    const id = makeId()
    for (const card of group) card.character = id
  }
  return cards
}

export type TreeMark = 'root' | 'branch' | 'last' | null

export function treeMarks(cards: Card[]): TreeMark[] {
  const groupOf = (c: Card | undefined) => (c && c.character && isLinkable(c) ? c.character : '')
  return cards.map((card, i) => {
    const group = groupOf(card)
    if (!group) return null
    const sameBefore = groupOf(cards[i - 1]) === group
    const sameAfter = groupOf(cards[i + 1]) === group
    if (!sameBefore) return sameAfter ? 'root' : null
    return sameAfter ? 'branch' : 'last'
  })
}

export function memberLabel(card: Card): string {
  const type = getTypeDef(card.type).id
  const role = card.roleName.trim() || '(no role name yet)'
  if (type === 'character-front') return 'Front'
  if (type === 'character-skills') return 'Skills'
  if (type === 'token') return 'Token'
  if (type === 'token-back') return 'Token back'
  if (type === 'character-role-alt-front') return 'Alt front'
  if (type === 'character-role-alt') return `Alt role: ${role}`
  return `Role: ${role}`
}

export function linkUnlinkedDemoCharacters(cards: Card[], demoCards: Card[], makeId: () => string): number {
  const linkedNames = new Set(cards.filter((c) => c.character && isLinkable(c)).map(nameKey))
  const names = new Set(demoCards.filter(isLinkable).map(nameKey).filter((k) => !linkedNames.has(k)))
  const before = linkGroups(cards).length
  linkCharactersByName(cards, makeId, names)
  return linkGroups(cards).length - before
}

export function duplicateCharacter(cards: Card[], groupId: string, makeId: () => string): { cards: Card[]; copies: Card[] } {
  const members = cards.filter((c) => c.character === groupId && isLinkable(c))
  if (!members.length) return { cards, copies: [] }
  const character = makeId()
  const name = `${groupMembers(members, groupId)[0].name} (copy)`
  const copies = members.map((c) => ({ ...structuredClone(c), id: makeId(), character, name }))
  const after = cards.indexOf(members[members.length - 1]) + 1
  return { cards: [...cards.slice(0, after), ...copies, ...cards.slice(after)], copies }
}
