import { defaultCheckLabel, getTypeDef, storyBaneKind } from './cardTypes'
import { parseChecks } from './render/checks'
import { PACG2E, customFrameDef, frameIdFor } from './templates/pacg2e'
import type { Card } from './types'

export type FrameWords = Record<string, string>

export const FRAME_WORDS = [
  { group: 'Card types', words: ['Ally', 'Armor', 'Barrier', 'Blessing', 'Character', 'Cohort', 'Item', 'Location', 'Monster', 'Proxy', 'Role', 'Scourge', 'Spell', 'Story Bane', 'Supporter', 'Weapon', 'Wildcard'] },
  { group: 'Checks', words: ['Check to Acquire', 'Check to Defeat', 'Or', 'Then', 'And', 'None', 'Type'] },
  { group: 'Text boxes', words: ['Powers', 'While Marked', 'When this is the hour', 'At This Location', 'To Close or To Guard', 'When Closed'] },
  { group: 'Location deck', words: ['Deck size', 'S', 'M', 'L'] },
  { group: 'Characters', words: ['Skills', 'Deck list', 'Favored card', 'Hand size', 'Proficiencies'] },
  { group: 'Character sheets only', words: ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma', 'Roles', 'Alt role', 'Alt roles'] },
] as const

const ALL_WORDS: string[] = FRAME_WORDS.flatMap((g) => [...g.words])

export function wordKey(word: string): string {
  return word.trim().toLowerCase()
}

export function frameWord(words: FrameWords | undefined, word: string): string {
  return words?.[wordKey(word)]?.trim() || word
}

export function parseFrameWords(raw: unknown): FrameWords {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter((e): e is [string, string] => typeof e[1] === 'string'))
}

export function withFrameWord(words: FrameWords, word: string, value: string): FrameWords {
  const { [wordKey(word)]: _old, ...rest } = words
  return value.trim() ? { ...rest, [wordKey(word)]: value } : rest
}

function frameDefOn(card: Card) {
  const type = getTypeDef(card.type)
  if (type.custom) return { def: customFrameDef(type), custom: true }
  const id = frameIdFor(card)
  return { def: id ? PACG2E.frames[id] : null, custom: false }
}

export function frameWordsOn(card: Card): string[] {
  const { def, custom } = frameDefOn(card)
  if (!def) return []
  const hasChecks = !!def.checks?.length && (!custom || !!card.check.trim())
  const checks = hasChecks ? parseChecks(card.check) : []
  const isNone = (skills: string[]) => skills.length === 1 && wordKey(skills[0]) === 'none'
  const found = [
    def.typeLabel,
    ...(def.subtype ? ['Type', storyBaneKind(card.subtype)] : []),
    ...(hasChecks && !card.checkLabel ? [defaultCheckLabel(card.type) || 'Check to Acquire'] : []),
    ...checks.slice(1).map((c) => c.connector || 'Then'),
    ...(checks.some((c) => isNone(c.skills)) ? ['None'] : []),
    ...(def.sections ? ['At This Location', 'To Close or To Guard', 'When Closed'] : []),
    ...(def.hourLabel ? ['When this is the hour'] : []),
    ...(!def.sections && card.powers.trim() ? [def.powersLabel ?? 'Powers'] : []),
    ...(def.deckTable ? ['Deck size', 'S', 'M', 'L', 'Monster', 'Barrier', 'Weapon', 'Spell', 'Armor', 'Item', 'Ally', 'Blessing'] : []),
    ...(def.skills ? ['Skills'] : []),
    ...(def.skills || def.role ? ['Hand size', 'Proficiencies'] : []),
    ...(def.characterDeck ? ['Deck list', 'Favored card', ...(card.cohort.trim() ? ['Cohort'] : [])] : []),
  ].map(wordKey)
  const ownLabel = ALL_WORDS.some((w) => wordKey(w) === wordKey(def.typeLabel)) ? [] : [def.typeLabel]
  return [...ownLabel, ...ALL_WORDS.filter((w) => found.includes(wordKey(w)))]
}

export function frameGroups(cards: Card[]): { group: string; words: readonly string[] }[] {
  const known = new Set(ALL_WORDS.map(wordKey))
  const extra = new Map<string, string>()
  for (const word of cards.flatMap(frameWordsOn)) if (!known.has(wordKey(word))) extra.set(wordKey(word), word)
  return FRAME_WORDS.map((g) => (g.group === 'Card types' ? { ...g, words: [...g.words, ...[...extra.values()].sort((a, b) => a.localeCompare(b))] } : g))
}
