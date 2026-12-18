import { ATTRIBUTES } from './character'
import { linkedCards } from './characterLink'
import { parseFrameWords, type FrameWords } from './frameWords'
import { parseChecks, type ParsedCheck } from './render/checks'
import { specialTraitColor } from './specialTrait'
import type { Card, Settings } from './types'

export const LANGUAGES_ENABLED = true

export const ORIGINAL_LANGUAGE = 'English'

export function languageSlug(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
}

export interface TranslatedText {
  text: string
  english: string
}

export interface Translation {
  words: Record<string, string>
  frame: FrameWords
  cards: Record<string, Record<string, TranslatedText>>
}

export type Translations = Record<string, Translation>

export function emptyTranslation(): Translation {
  return { words: {}, frame: {}, cards: {} }
}

const isRecord = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === 'object' && !Array.isArray(raw)

function parseTexts(raw: unknown): Record<string, TranslatedText> {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([slot, v]) => (isRecord(v) && typeof v.text === 'string' ? [[slot, { text: v.text, english: typeof v.english === 'string' ? v.english : '' }]] : [])),
  )
}

function parseWords(raw: unknown): Record<string, string> {
  const words = new Map<string, string>()
  for (const [word, text] of Object.entries(parseFrameWords(raw))) {
    if (text.trim() || !words.has(wordKey(word))) words.set(wordKey(word), text)
  }
  return Object.fromEntries(words)
}

export function parseTranslations(raw: unknown): Translations {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([, t]) => isRecord(t))
      .map(([code, t]) => {
        const { words, frame, cards } = t as Record<string, unknown>
        return [code, { words: parseWords(words), frame: parseFrameWords(frame), cards: isRecord(cards) ? Object.fromEntries(Object.entries(cards).map(([id, texts]) => [id, parseTexts(texts)])) : {} }]
      }),
  )
}

export const TEXT_FIELDS = [
  { key: 'name', label: 'Name', rows: 1, numbers: false },
  { key: 'roleName', label: 'Role name', rows: 1, numbers: false },
  { key: 'checkLabel', label: 'Check label', rows: 1, numbers: true },
  { key: 'powers', label: 'Powers', rows: 6, numbers: true },
  { key: 'hour', label: 'When this is the hour', rows: 2, numbers: true },
  { key: 'atLocation', label: 'At this location', rows: 3, numbers: true },
  { key: 'toClose', label: 'To close', rows: 3, numbers: true },
  { key: 'whenClosed', label: 'When closed', rows: 3, numbers: true },
  { key: 'villain', label: 'Villain', rows: 1, numbers: false },
  { key: 'reward', label: 'Reward', rows: 2, numbers: true },
  { key: 'favoredCard', label: 'Favored card', rows: 1, numbers: false },
  { key: 'cohort', label: 'Cohort', rows: 1, numbers: false },
  { key: 'flavor', label: 'Flavor text', rows: 3, numbers: false },
  { key: 'licenseLine', label: 'Line at the bottom', rows: 1, numbers: false },
] as const satisfies { key: keyof Card; label: string; rows: number; numbers: boolean }[]

export interface Slot {
  key: string
  label: string
  english: string
  rows: number
  numbers: boolean
}

function isAttributeLine(line: string): boolean {
  return !line.includes(':') && (ATTRIBUTES as readonly string[]).includes(line.trim().split(/\s+/)[0].toLowerCase())
}

export function cardSlots(card: Card): Slot[] {
  const slots: Slot[] = TEXT_FIELDS.map(({ key, ...rest }) => ({ key, ...rest, english: card[key] }))
  const add = (key: string, label: string, english: string, rows = 1) => slots.push({ key, label, english, rows, numbers: true })
  card.list.split('\n').forEach((line, i) => add(`list.${i}`, `List, line ${i + 1}`, line))
  card.skills.split('\n').forEach((line, i) => !isAttributeLine(line) && add(`skills.${i}`, 'Skill', line))
  if (hasProficiencyText(card)) add('proficiencies', 'Proficiencies', card.proficiencies)
  card.wildcard.forEach((w, i) => {
    add(`wildcard.${i}.title`, `Entry ${i + 1} title`, w.title)
    add(`wildcard.${i}.text`, `Entry ${i + 1} text`, w.text, 2)
  })
  card.roster.columns.forEach((c, i) => add(`roster.${i}`, `Roster column ${i + 1}`, c))
  card.roster.cells.forEach((row, r) => row.forEach((c, i) => add(`roster.${r}.${i}`, `Roster row ${r + 1}, column ${i + 1}`, c)))
  return slots.filter((s) => s.english.trim())
}

export function wordKey(word: string): string {
  return word.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function translatedWord(translation: Translation, word: string): string {
  const text: unknown = translation.words[wordKey(word)]
  return typeof text === 'string' ? text : ''
}

export function setWord(translation: Translation, word: string, text: string) {
  translation.words = { ...translation.words, [wordKey(word)]: text }
}

const isNone = (skill: string) => wordKey(skill) === 'none'
const hasProficiencyText = (card: Card) => card.proficiencies.includes('[')
const proficiencyWords = (card: Card) => (hasProficiencyText(card) ? [] : card.proficiencies.split(/[,;]/).map((p) => p.trim()).filter(Boolean))

export function uniqueWords(words: string[]): string[] {
  const unique = new Map<string, string>()
  for (const word of words) if (word.trim() && !unique.has(wordKey(word))) unique.set(wordKey(word), word.trim())
  return [...unique.values()]
}

const wordsBesideTraits = (card: Card) => [...card.specialTraits.map((t) => t.name), ...parseChecks(card.check).flatMap((c) => c.skills.filter((s) => !isNone(s))), ...proficiencyWords(card)]

export function cardWords(card: Card): string[] {
  return uniqueWords([...card.traits, ...wordsBesideTraits(card)])
}

export function setWordsBesideTraits(cards: Card[]): string[] {
  return uniqueWords(cards.flatMap(wordsBesideTraits)).sort((a, b) => a.localeCompare(b))
}

function formatCheck({ connector, skills, difficulty }: ParsedCheck): string {
  return [connector && `${connector}:`, skills.join(', '), difficulty].filter(Boolean).join(' ')
}

export function cardIn(card: Card, translation: Translation): Card {
  const texts = translation.cards[card.id] ?? {}
  const slots = new Map(cardSlots(card).map((s) => [s.key, s]))
  const read = (key: string, english: string) => (slots.has(key) && texts[key]?.text.trim() ? texts[key].text : english)
  const word = (english: string) => translatedWord(translation, english).replace(/[,;/\s]+/g, ' ').trim() || english
  const lines = (key: string, text: string) => text.split('\n').map((line, i) => read(`${key}.${i}`, line).replace(/\n+/g, ' ')).join('\n')
  const checks = parseChecks(card.check)
  const translatedCheck = checks.some((c) => c.skills.some((s) => word(s) !== s))
  return {
    ...card,
    ...Object.fromEntries(TEXT_FIELDS.map(({ key }) => [key, read(key, card[key])])),
    traits: card.traits.map(word),
    specialTraits: card.specialTraits.map((t) => ({ name: word(t.name), color: specialTraitColor(t) })),
    check: translatedCheck ? checks.map((c) => formatCheck({ ...c, skills: c.skills.map((s) => (isNone(s) ? s : word(s))) })).join('\n') : card.check,
    list: lines('list', card.list),
    skills: lines('skills', card.skills),
    proficiencies: hasProficiencyText(card) ? read('proficiencies', card.proficiencies) : proficiencyWords(card).map(word).join(', '),
    wildcard: card.wildcard.map((w, i) => ({ title: read(`wildcard.${i}.title`, w.title), text: read(`wildcard.${i}.text`, w.text) })),
    roster: {
      columns: card.roster.columns.map((c, i) => read(`roster.${i}`, c)),
      cells: card.roster.cells.map((row, r) => row.map((c, i) => read(`roster.${r}.${i}`, c))),
    },
  }
}

function attributeWords(translation: Translation): FrameWords {
  return Object.fromEntries(ATTRIBUTES.filter((a) => translatedWord(translation, a).trim()).map((a) => [a, translatedWord(translation, a)]))
}

export function inLanguage(cards: Card[], settings: Settings, translation: Translation | undefined): { cards: Card[]; settings: Settings } {
  if (!translation) return { cards, settings }
  return { cards: cards.map((c) => cardIn(c, translation)), settings: { ...settings, frameWords: { ...attributeWords(translation), ...translation.frame } } }
}

export function setText(translation: Translation, cards: Card[], card: Card, key: string, text: string) {
  for (const c of key === 'name' ? [card, ...linkedCards(cards, card)] : [card]) {
    const english = cardSlots(c).find((s) => s.key === key)?.english ?? ''
    const { [key]: _old, ...rest } = translation.cards[c.id] ?? {}
    translation.cards[c.id] = text.trim() ? { ...rest, [key]: { text, english } } : rest
  }
}

export function copyTexts(translations: Translations, ids: [string, string][]) {
  for (const t of Object.values(translations)) {
    for (const [from, to] of ids) if (t.cards[from]) t.cards[to] = structuredClone(t.cards[from])
  }
}

export function sameCards(before: Card[], after: Card[]): [string, string][] {
  const afterIds = new Set(after.map((c) => c.id))
  const beforeIds = new Set(before.map((c) => c.id))
  const key = (c: Card) => `${wordKey(c.name)}|${c.type}|${wordKey(c.roleName)}|${wordKey(c.level)}`
  const left = before.filter((c) => !afterIds.has(c.id))
  return after.flatMap((card): [string, string][] => {
    const i = beforeIds.has(card.id) ? -1 : left.findIndex((c) => key(c) === key(card))
    return i < 0 ? [] : [[left.splice(i, 1)[0].id, card.id]]
  })
}

export function bringTranslations(into: Translations, from: Translations, cards: Card[], newIds: Map<string, string>): { translations: Translations; languages: string[] } {
  const translations = structuredClone(into)
  const languages: string[] = []
  const used = new Set(cards.flatMap(cardWords).map(wordKey))
  for (const [name, source] of Object.entries(from)) {
    const words = Object.fromEntries(Object.entries(source.words).filter(([word, text]) => used.has(word) && text.trim()))
    const texts = cards.flatMap((c) => (Object.keys(source.cards[c.id] ?? {}).length ? [[newIds.get(c.id) ?? c.id, structuredClone(source.cards[c.id])]] : []))
    if (!Object.keys(words).length && !texts.length) continue
    const known = Object.keys(translations).find((l) => wordKey(l) === wordKey(name)) ?? name
    const target = translations[known] ?? emptyTranslation()
    const filled = Object.fromEntries(Object.entries(target.words).filter(([, text]) => text.trim()))
    translations[known] = { words: { ...words, ...filled }, frame: { ...source.frame, ...target.frame }, cards: { ...target.cards, ...Object.fromEntries(texts) } }
    languages.push(known)
  }
  return { translations, languages }
}

export function oldEnglish(translation: Translation, card: Card, slot: Slot): string | null {
  const saved = translation.cards[card.id]?.[slot.key]
  return saved && saved.english !== slot.english ? saved.english : null
}

export function numberTokens(text: string): string[] {
  const dice: string[] = []
  const rest = text
    .replace(/\[\[[^\]]*\]\]/g, ' ')
    .replace(/\[ ?\]/g, ' ')
    .replace(/(^|[^\p{L}\d])(\d*)[dkw](\d+)(?![\p{L}\d])/giu, (_, lead: string, count: string, die: string) => {
      dice.push(`${count || '1'}d${die}`)
      return `${lead} `
    })
  return [...dice, ...(rest.match(/\d+|#/g) ?? [])].sort()
}

export function numberMismatch(slot: Slot, text: string): { english: string; here: string } | null {
  if (!slot.numbers || !text.trim()) return null
  const [english, here] = [numberTokens(slot.english).join(', '), numberTokens(text).join(', ')]
  return english === here ? null : { english, here }
}

export interface Progress {
  total: number
  done: number
  missing: number
  changed: number
  numbers: number
}

export function cardProgress(card: Card, translation: Translation): Progress {
  const slots = cardSlots(card).filter((s) => /\p{L}/u.test(s.english))
  const words = cardWords(card)
  const text = (s: Slot) => translation.cards[card.id]?.[s.key]?.text ?? ''
  return {
    total: slots.length + words.length,
    done: slots.filter((s) => text(s).trim()).length + words.filter((w) => translatedWord(translation, w).trim()).length,
    missing: slots.filter((s) => !text(s).trim()).length,
    changed: slots.filter((s) => oldEnglish(translation, card, s) !== null).length,
    numbers: slots.filter((s) => numberMismatch(s, text(s))).length,
  }
}
