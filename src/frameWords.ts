import { defaultCheckLabel, storyBaneKind } from './cardTypes'
import { parseChecks } from './render/checks'
import { PACG2E, frameIdFor } from './templates/pacg2e'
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

export function frameWordsOn(card: Card): string[] {
  const id = frameIdFor(card)
  const def = id ? PACG2E.frames[id] : null
  if (!def) return []
  const checks = def.checks?.length ? parseChecks(card.check) : []
  const isNone = (skills: string[]) => skills.length === 1 && wordKey(skills[0]) === 'none'
  const found = [
    def.typeLabel,
    ...(def.subtype ? ['Type', storyBaneKind(card.subtype)] : []),
    ...(def.checks?.length && !card.checkLabel ? [defaultCheckLabel(card.type) || 'Check to Acquire'] : []),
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
  return ALL_WORDS.filter((w) => found.includes(wordKey(w)))
}
