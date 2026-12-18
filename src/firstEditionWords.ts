import { cardKind, defaultCheckLabel, getTypeDef } from './cardTypes'
import { ATTRIBUTES, CHARACTER_DECK_TYPES, parseHandSize } from './character'
import { wordKey } from './frameWords'
import { DECK_TYPES, locationSections } from './location'
import { parseBlocks } from './render/richText'
import { parseChecks } from './render/checks'
import { STORY_FIELDS, listLines } from './storyCard'
import { proficiencyList } from './templates/firstEditionCharacter'
import { textSections } from './templates/firstEditionParts'
import type { Card } from './types'

export const FIRST_EDITION_FRAME_WORDS: { group: string; words: string[] }[] = [
  { group: 'Card types', words: ['Ally', 'Armor', 'Barrier', 'Blessing', 'Item', 'Loot', 'Monster', 'Spell', 'Weapon', 'Henchman', 'Villain', 'Location', 'Character', 'Role', 'Token', 'Scenario', 'Adventure', 'Adventure Path'] },
  { group: 'Checks', words: ['Type', 'Check to Acquire', 'Check to Defeat', 'Or', 'Then', 'And', 'None'] },
  { group: 'Text boxes', words: ['Powers', 'At This Location', 'When Closing', 'When Permanently Closed', 'During This Scenario', 'During This Adventure', 'During This Adventure Path', 'Reward'] },
  { group: 'Locations', words: ['Deck list'] },
  { group: 'Scenarios and adventures', words: ['Villains', 'Henchmen', 'Players', 'Locations', 'Complete these scenarios, in this order:', 'Complete these adventures, in this order:'] },
  { group: 'Characters', words: ['Skills', 'Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma', 'Hand size', 'Proficient with', 'Cards list', 'Favored card type'] },
]

const capitalized = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)
const isNone = (skill: string) => wordKey(skill) === 'none'
const BOON_OR_BANE = ['weapon', 'spell', 'armor', 'item', 'ally', 'blessing', 'loot', 'barrier', 'monster', 'henchman-1e', 'villain-1e']

function checkWords(card: Card): string[] {
  const checks = parseChecks(card.check)
  const label = card.checkLabel.trim() || defaultCheckLabel(card.type)
  if (!checks.length || !label) return []
  return [
    ...(card.checkLabel.trim() ? [] : [label]),
    ...checks.slice(1).map((c) => c.connector || 'Or'),
    ...(checks.some((c) => c.skills.some(isNone) || (!c.skills.length && !c.difficulty)) ? ['None'] : []),
  ]
}

function powersWords(card: Pick<Card, 'powers' | 'flavor'>): string[] {
  return textSections(card, 'Powers').some((s) => s.title === 'Powers') ? ['Powers'] : []
}

function characterBoxWords(card: Card): string[] {
  const { count, feats } = parseHandSize(card.handSize)
  return ['Powers', ...(count || feats.length ? ['Hand size'] : []), ...(proficiencyList(card.proficiencies).length ? ['Proficient with'] : [])]
}

function storyWords(card: Card, id: string): string[] {
  const during = STORY_FIELDS[id].during!
  if (id === 'scenario') return ['Henchmen', card.villain.includes(',') ? 'Villains' : 'Villain', ...(!card.villain.trim() || !listLines(card.list).length ? ['None'] : []), during, 'Reward']
  const order = id === 'adventure' ? 'Complete these scenarios, in this order:' : 'Complete these adventures, in this order:'
  return [order, ...(card.powers.trim() ? [during] : []), 'Reward']
}

function wordsOn(card: Card): string[] {
  const { id, label, custom } = getTypeDef(card.type)
  const kind = cardKind(card.type, card.subtype)
  if (BOON_OR_BANE.includes(id) || custom === 'boon' || custom === 'bane') return [label, ...(kind ? ['Type', kind] : []), ...checkWords(card), ...powersWords(card)]
  switch (id) {
    case 'location':
      return [label, ...locationSections(card.type, '1e').map((s) => s.heading), 'Deck list', ...DECK_TYPES.map(capitalized)]
    case 'location-back':
      return ['Location', ...locationSections(card.type, '1e').filter((s) => parseBlocks(card[s.key]).length).map((s) => s.heading)]
    case 'scenario':
    case 'adventure':
    case 'adventure-path':
      return [label, ...storyWords(card, id)]
    case 'scenario-back':
      return ['Scenario', 'Players', 'Locations']
    case 'adventure-back':
    case 'adventure-path-back':
      return [getTypeDef(id.replace(/-back$/, '')).label]
    case 'character-front':
      return ['Character', 'Cards list', ...CHARACTER_DECK_TYPES.map(capitalized), ...(card.favoredCard.trim() ? ['Favored card type'] : [])]
    case 'character-skills':
      return ['Character', 'Skills', ...ATTRIBUTES.map(capitalized), ...characterBoxWords(card)]
    case 'character-role':
      return ['Role', ...characterBoxWords(card)]
    case 'token-back':
      return ['Token']
    default:
      return []
  }
}

export function firstEditionFrameWordsOn(card: Card): string[] {
  const unique = new Map<string, string>()
  for (const word of wordsOn(card)) if (word.trim() && !unique.has(wordKey(word))) unique.set(wordKey(word), word.trim())
  return [...unique.values()]
}

export function firstEditionFrameGroups(cards: Card[]): { group: string; words: string[] }[] {
  const known = new Set(FIRST_EDITION_FRAME_WORDS.flatMap((g) => g.words.map(wordKey)))
  const extra = new Map<string, string>()
  for (const word of cards.flatMap(firstEditionFrameWordsOn)) if (!known.has(wordKey(word))) extra.set(wordKey(word), word)
  return FIRST_EDITION_FRAME_WORDS.map((g) => (g.group === 'Card types' ? { ...g, words: [...g.words, ...[...extra.values()].sort((a, b) => a.localeCompare(b))] } : g))
}
