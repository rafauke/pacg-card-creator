import type { Card } from './types'
import { CARD_TYPES, CATEGORY_LABELS, getTypeDef, isInEdition, type CardCategory, type Edition } from './cardTypes'
import { parseSkills } from './character'
import { resolveDifficulty } from './checkOdds'
import { parseChecks } from './render/checks'

export const OTHER_LEVEL = 'Other'

export const COMMON_SKILLS = [
  'Combat', 'Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma',
  'Acrobatics', 'Arcane', 'Craft', 'Diplomacy', 'Disable', 'Divine', 'Fortitude', 'Knowledge', 'Melee', 'Perception', 'Ranged', 'Stealth', 'Survival',
]

const ALWAYS_LISTED = new Set(['weapon', 'spell', 'armor', 'item', 'ally', 'blessing', 'monster', 'barrier', 'story-bane', 'henchman-1e', 'villain-1e'])
const TYPES_TO_DEFEAT = new Set(['monster', 'barrier', 'story-bane', 'scourge', 'henchman-1e', 'villain-1e'])

export interface TypeRow {
  id: string
  label: string
  ids: string[]
  byLevel: string[][]
}

export interface TypeGroup {
  label: string
  rows: TypeRow[]
}

export interface SkillRow {
  name: string
  defeat: string[]
  acquire: string[]
}

export interface DifficultyRange {
  min: number
  max: number
  average: number
  minIds: string[]
  maxIds: string[]
}

export interface DifficultyRow {
  label: string
  byLevel: (DifficultyRange | null)[]
}

export interface SetOverview {
  levels: string[]
  groups: TypeGroup[]
  skills: SkillRow[]
  unusedSkills: string[]
  difficultyLevels: string[]
  difficulties: DifficultyRow[]
  unreadable: string[]
  usesAdventure: boolean
}

export function levelColumn(level: string): string {
  const trimmed = level.trim()
  if (/^\d+$/.test(trimmed)) return String(Number(trimmed))
  return /^[a-z]$/i.test(trimmed) ? trimmed.toUpperCase() : OTHER_LEVEL
}

function levelColumns(cards: Card[]): string[] {
  const rank = (level: string) => (level === OTHER_LEVEL ? Infinity : /^\d/.test(level) ? Number(level) : -1)
  return [...new Set(cards.map((c) => levelColumn(c.level)))].sort((a, b) => (rank(a) === rank(b) ? a.localeCompare(b) : rank(a) - rank(b)))
}

function typeGroups(cards: Card[], levels: string[], edition: Edition): TypeGroup[] {
  const known = new Set(CARD_TYPES.map((t) => t.id))
  const unknown = new Map(cards.map((c) => getTypeDef(c.type)).filter((t) => !known.has(t.id)).map((t) => [t.id, t]))
  const rows = [...CARD_TYPES, ...unknown.values()].map(({ id, label, category }) => {
    const members = cards.filter((c) => getTypeDef(c.type).id === id)
    return { id, label, category, ids: members.map((c) => c.id), byLevel: levels.map((level) => members.filter((c) => levelColumn(c.level) === level).map((c) => c.id)) }
  })
  const order: CardCategory[] = ['bane', 'boon', 'support', 'other']
  return order
    .map((category) => ({ label: CATEGORY_LABELS[category], rows: rows.filter((r) => r.category === category && (r.ids.length || (ALWAYS_LISTED.has(r.id) && isInEdition(r.id, edition)))) }))
    .filter((g) => g.rows.length)
}

interface CountedCheck {
  card: Card
  typeId: string
  level: string
  toDefeat: boolean
  skills: string[]
  difficulty: string
}

function countedChecks(cards: Card[]): CountedCheck[] {
  return cards.flatMap((card) => {
    const { id, category } = getTypeDef(card.type)
    const toDefeat = TYPES_TO_DEFEAT.has(id)
    if (!toDefeat && category !== 'boon') return []
    return parseChecks(card.check)
      .filter((c) => c.difficulty || (c.skills.length && c.skills.join().toLowerCase() !== 'none'))
      .map(({ skills, difficulty }) => ({ card, typeId: id, level: levelColumn(card.level), toDefeat, skills, difficulty }))
  })
}

const skillKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

function skillRows(checks: CountedCheck[]): SkillRow[] {
  const rows = new Map<string, SkillRow>()
  for (const { card, toDefeat, skills } of checks) {
    for (const name of skills) {
      const key = skillKey(name)
      const row = rows.get(key) ?? { name: COMMON_SKILLS.find((s) => s.toLowerCase() === key) ?? name, defeat: [], acquire: [] }
      const ids = toDefeat ? row.defeat : row.acquire
      if (!ids.includes(card.id)) ids.push(card.id)
      rows.set(key, row)
    }
  }
  const total = (r: SkillRow) => r.defeat.length + r.acquire.length
  return [...rows.values()].sort((a, b) => total(b) - total(a) || a.name.localeCompare(b.name))
}

function characterSkills(cards: Card[]): string[] {
  return cards
    .filter((c) => getTypeDef(c.type).id === 'character-skills')
    .flatMap((c) => parseSkills(c.skills).flatMap((a) => a.skills))
    .filter((line) => line.includes(':'))
    .map((line) => line.split(':')[0].trim())
    .filter(Boolean)
}

function range(values: { id: string; value: number }[]): DifficultyRange | null {
  if (!values.length) return null
  const numbers = values.map((v) => v.value)
  const min = Math.min(...numbers)
  const max = Math.max(...numbers)
  const idsWith = (value: number) => [...new Set(values.filter((v) => v.value === value).map((v) => v.id))]
  return { min, max, average: numbers.reduce((sum, n) => sum + n, 0) / numbers.length, minIds: idsWith(min), maxIds: idsWith(max) }
}

const isCombat = (check: CountedCheck) => check.skills.some((s) => skillKey(s) === 'combat')

function difficultyRows(checks: CountedCheck[], levels: string[], adventure: number): DifficultyRow[] {
  const row = (label: string, own: CountedCheck[]): DifficultyRow => ({
    label,
    byLevel: levels.map((level) =>
      range(
        own
          .filter((c) => c.level === level)
          .map((c) => ({ id: c.card.id, value: resolveDifficulty(c.difficulty, adventure) }))
          .filter((v): v is { id: string; value: number } => v.value !== null),
      ),
    ),
  })
  const order: CardCategory[] = ['bane', 'support', 'boon']
  return order
    .flatMap((category) => CARD_TYPES.filter((t) => t.category === category))
    .flatMap(({ id, label }) => {
      const own = checks.filter((c) => c.typeId === id)
      const combat = own.filter(isCombat)
      return combat.length ? [row(`${label}, combat`, combat), row(`${label}, other checks`, own.filter((c) => !isCombat(c)))] : [row(label, own)]
    })
    .filter((r) => r.byLevel.some(Boolean))
}

export function setOverview(cards: Card[], adventure: number, edition: Edition = '2e'): SetOverview {
  const levels = levelColumns(cards)
  const checks = countedChecks(cards)
  const skills = skillRows(checks)
  const used = new Set(skills.map((s) => skillKey(s.name)))
  const known = new Map([...characterSkills(cards), ...COMMON_SKILLS].map((s) => [skillKey(s), s]))
  const difficultyLevels = levels.filter((level) => checks.some((c) => c.level === level && resolveDifficulty(c.difficulty, adventure) !== null))
  return {
    levels,
    groups: typeGroups(cards, levels, edition),
    skills,
    unusedSkills: [...known].filter(([key]) => !used.has(key)).map(([, name]) => name).sort((a, b) => a.localeCompare(b)),
    difficultyLevels,
    difficulties: difficultyRows(checks, difficultyLevels, adventure),
    unreadable: [...new Set(checks.filter((c) => resolveDifficulty(c.difficulty, adventure) === null).map((c) => c.card.id))],
    usesAdventure: checks.some((c) => c.difficulty.includes('#')),
  }
}
