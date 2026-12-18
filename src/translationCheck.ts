import { ATTRIBUTES } from './character'
import { sheetGroups } from './characterLink'
import type { Edition } from './cardTypes'
import { firstEditionFrameWordsOn } from './firstEditionWords'
import { frameWordsOn, wordKey as frameKey } from './frameWords'
import { plural } from './plural'
import { cardProgress, setWordsBesideTraits, translatedWord, uniqueWords, wordKey, type Translation } from './translation'
import type { Card } from './types'

export interface SetWords {
  traits: string[]
  skills: string[]
  frame: string[]
}

export interface TranslationCheck {
  missing: string[]
  changed: string[]
  numbers: string[]
  words: SetWords
  ready: boolean
}

function sheetWords(cards: Card[]): string[] {
  const groups = sheetGroups(cards)
  const withRoles = (kind: string) => groups.filter((g) => g.kind === kind && g.roles.length)
  return [
    ...(groups.some((g) => g.skills) ? ATTRIBUTES : []),
    ...(withRoles('character').length ? ['Roles'] : []),
    ...(groups.some((g) => g.kind === 'alt-role') ? ['Alt role', 'Alt roles'] : []),
  ]
}

export function setWords(cards: Card[], edition: Edition): SetWords {
  const traits = uniqueWords(cards.flatMap((c) => c.traits)).sort((a, b) => a.localeCompare(b))
  const known = new Set(traits.map(wordKey))
  return {
    traits,
    skills: setWordsBesideTraits(cards).filter((w) => !known.has(wordKey(w))),
    frame: edition === '2e' ? uniqueWords([...cards.flatMap(frameWordsOn), ...sheetWords(cards)]) : uniqueWords(cards.flatMap(firstEditionFrameWordsOn)),
  }
}

export function missingWords({ traits, skills, frame }: SetWords, translation: Translation): SetWords {
  const noWord = (word: string) => !translatedWord(translation, word).trim()
  const isAttribute = (word: string) => (ATTRIBUTES as readonly string[]).includes(frameKey(word))
  return {
    traits: traits.filter(noWord),
    skills: skills.filter(noWord),
    frame: frame.filter((w) => !translation.frame[frameKey(w)]?.trim() && !(isAttribute(w) && !noWord(w))),
  }
}

export function checkTranslation(cards: Card[], words: SetWords, translation: Translation): TranslationCheck {
  const progress = cards.map((c) => ({ id: c.id, ...cardProgress(c, translation) }))
  const ids = (key: 'missing' | 'changed' | 'numbers') => progress.filter((p) => p[key]).map((p) => p.id)
  const result = { missing: ids('missing'), changed: ids('changed'), numbers: ids('numbers'), words: missingWords(words, translation) }
  return { ...result, ready: !result.missing.length && !result.changed.length && !wordCount(result.words) }
}

export const wordCount = ({ traits, skills, frame }: SetWords) => traits.length + skills.length + frame.length

export function checkSummary(check: TranslationCheck): string {
  const words = wordCount(check.words)
  return [
    check.missing.length && `${plural(check.missing.length, 'card')} with missing text`,
    words && `${plural(words, 'word')} without a translation`,
    check.changed.length && `${plural(check.changed.length, 'card')} changed in English`,
  ].filter(Boolean).join(', ')
}
