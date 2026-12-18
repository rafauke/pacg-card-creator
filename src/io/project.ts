import type { Card, Project, Settings, TraitNote } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import { blankCard, cardFromRecord } from '../cards'
import { resolveTypeId } from '../cardTypes'
import { resolveBackRefs } from '../cardBack'
import { migrateLocationPowers, parseDeckList } from '../location'
import { parseCharacterDeck, parseCohort } from '../character'
import { parseWildcard } from '../wildcard'
import { parseRoster } from '../roster'
import { parseSpecialTraits } from '../specialTrait'
import { parseTraitNotes } from '../traits'
import { parseTranslations, type Translations } from '../translation'
import { refuseNewerVersion } from './formatVersion'

export const SET_VERSION = 3
const VERSION_WITH_LANGUAGES = 2
const VERSION_WITHOUT_LANGUAGES = 1

export function stampVersion<T extends { translations?: Translations; settings?: Partial<Settings> }>(project: T): T & { version: number } {
  if (project.settings?.customTypes?.length) return { ...project, version: SET_VERSION }
  return { ...project, version: Object.keys(project.translations ?? {}).length ? VERSION_WITH_LANGUAGES : VERSION_WITHOUT_LANGUAGES }
}

export interface ParsedProject {
  name?: string
  cards: Card[]
  settings?: Settings
  images: Record<string, string>
  traits: TraitNote[]
  translations?: Translations
}

export function emptyProject(name: string, settings: Settings = DEFAULT_SETTINGS): Project {
  return { version: VERSION_WITHOUT_LANGUAGES, name, settings: { ...settings }, cards: [], images: {}, traits: [], translations: {} }
}

function withSettingDefaults(stored: (Partial<Settings> & { style?: string }) | undefined): Settings {
  const { style: _style, ...rest } = stored ?? {}
  const settings = { ...DEFAULT_SETTINGS, ...rest }
  if (settings.cardWidthMm === 63 && settings.cardHeightMm === 88) {
    settings.cardWidthMm = DEFAULT_SETTINGS.cardWidthMm
    settings.cardHeightMm = DEFAULT_SETTINGS.cardHeightMm
  }
  return settings
}

function normalizeStoredCard({ color: _color, imageTransparent: _transparent, imageFit: _fit, artOnPaper: _onPaper, specialTrait, specialTraitColor, ...c }: Card & { color?: string; imageTransparent?: boolean; imageFit?: string; artOnPaper?: boolean | null; specialTrait?: string; specialTraitColor?: string }): Card {
  return migrateLocationPowers({ ...blankCard(), ...c, specialTraits: parseSpecialTraits(c.specialTraits, specialTrait, specialTraitColor), deck: parseDeckList(c.deck), characterDeck: parseCharacterDeck(c.characterDeck), wildcard: parseWildcard(c.wildcard), roster: parseRoster(c.roster), cohort: parseCohort(c.cohort, c.characterDeck), type: resolveTypeId(c.type ?? '') ?? c.type })
}

export function liftSharedSetMark(cards: Card[], settings: Settings, stored: Partial<Settings> | undefined): { cards: Card[]; settings: Settings } {
  if (stored && 'setName' in stored) return { cards, settings }
  const marks = new Set(cards.map((c) => `${c.set.trim()}\n${c.setIcon.trim()}`))
  if (marks.size !== 1 || !cards.length) return { cards, settings }
  const [first] = cards
  if (!first.set.trim() && !first.setIcon.trim()) return { cards, settings }
  return {
    settings: { ...settings, setName: first.set.trim(), setIcon: first.setIcon.trim() },
    cards: cards.map((c) => ({ ...c, set: '', setIcon: '' })),
  }
}

export function normalizeStoredProject(raw: unknown, fallbackName: string): Project | null {
  if (!raw || typeof raw !== 'object') return null
  refuseNewerVersion((raw as Partial<Project>).version, SET_VERSION)
  if (!Array.isArray((raw as Project).cards)) return null
  const p = raw as Partial<Project>
  const lifted = liftSharedSetMark(p.cards!.map(normalizeStoredCard), withSettingDefaults(p.settings), p.settings)
  return stampVersion({
    name: (typeof p.name === 'string' && p.name.trim()) || fallbackName,
    settings: lifted.settings,
    cards: lifted.cards,
    images: p.images ?? {},
    traits: parseTraitNotes(p.traits),
    translations: parseTranslations(p.translations),
  })
}

function cardsFromRecords(records: unknown[]): Card[] {
  const cards = records.map((r) => cardFromRecord(r as Record<string, unknown>))
  resolveBackRefs(cards)
  return cards
}

export function parseProjectJson(text: string): ParsedProject {
  const data: unknown = JSON.parse(text)
  if (Array.isArray(data)) return { cards: cardsFromRecords(data), images: {}, traits: [] }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>
    refuseNewerVersion(obj.version, SET_VERSION)
    const rawCards = Array.isArray(obj.cards) ? obj.cards : []
    const cards = cardsFromRecords(rawCards)
    const images = obj.images && typeof obj.images === 'object' ? (obj.images as Record<string, string>) : {}
    const traits = parseTraitNotes(obj.traits)
    const translations = parseTranslations(obj.translations)
    const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : undefined
    if (!obj.settings || typeof obj.settings !== 'object') return { name, cards, images, traits, translations }
    const stored = obj.settings as Partial<Settings>
    const lifted = liftSharedSetMark(cards, withSettingDefaults(stored), stored)
    return { name, cards: lifted.cards, settings: lifted.settings, images, traits, translations }
  }
  throw new Error('JSON must be an array of cards or an object with a "cards" array')
}

export function projectToJson(p: Project, includeImages: boolean): string {
  const out: Project = stampVersion(includeImages ? p : { ...p, images: {} })
  return JSON.stringify(out, null, 2)
}
