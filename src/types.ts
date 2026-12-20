import type { WildcardEntry } from './wildcard'
import type { Roster } from './roster'
import type { SpecialTrait } from './specialTrait'
import type { Translations } from './translation'
import type { FrameWords } from './frameWords'
import type { CustomType } from './cardTypes'

export interface Card {
  id: string
  name: string
  type: string
  level: string
  traits: string[]
  specialTraits: SpecialTrait[]
  checkLabel: string
  check: string
  powers: string
  flavor: string
  hour: string
  subtype: string
  atLocation: string
  toClose: string
  whenClosed: string
  villain: string
  list: string
  reward: string
  deck: DeckList
  favoredCard: string
  handSize: string
  proficiencies: string
  skills: string
  roleName: string
  characterDeck: CharacterDeck
  cohort: string
  character: string
  back: string
  wildcard: WildcardEntry[]
  roster: Roster
  image: string
  imageScale: number
  imageX: number
  imageY: number
  imageRotation: number
  imageMirror: boolean
  set: string
  setIcon: string
  number: string
  licenseLine: string
  count: number
}

export type DeckList = Record<'monster' | 'barrier' | 'weapon' | 'spell' | 'armor' | 'item' | 'ally' | 'blessing', string[]>

export type CharacterDeck = Record<'weapon' | 'spell' | 'armor' | 'item' | 'ally' | 'blessing', string>

export type PaperSize = 'a4' | 'letter'

export interface Settings {
  cardWidthMm: number
  cardHeightMm: number
  bleedMm: number
  dpi: number
  paper: PaperSize
  gridBleed: boolean
  exportBleed: boolean
  exportCopies: boolean
  doubleSidedCharacters: boolean
  gridGapMm: number
  cutMarks: boolean
  cardBacks: boolean
  backImage: string
  maxImagePx: number
  licenseLine: string
  hideBottomLine: boolean
  showCardNumbers: boolean
  template: string
  setName: string
  setIcon: string
  setIconScale: number
  setIconX: number
  setIconY: number
  setIconRotation: number
  setLogo: string
  setLogoScale: number
  setLogoX: number
  setLogoY: number
  setLogoRotation: number
  journalId: string
  frameWords?: FrameWords
  customTypes?: CustomType[]
}

export interface TraitNote {
  name: string
  note: string
}

export interface Project {
  version: number
  name: string
  settings: Settings
  cards: Card[]
  images: Record<string, string>
  traits: TraitNote[]
  translations: Translations
}

export const PAPER_MM: Record<PaperSize, { w: number; h: number; label: string }> = {
  a4: { w: 210, h: 297, label: 'A4 (210 x 297 mm)' },
  letter: { w: 215.9, h: 279.4, label: 'Letter (8.5 x 11 in)' },
}

export const CARD_SIZES = [
  { label: 'Poker (2.5 x 3.5 in)', w: 63.5, h: 88.9 },
  { label: 'PACG standard (63 x 88 mm)', w: 63, h: 88 },
]

export const DEFAULT_SETTINGS: Settings = {
  cardWidthMm: 63.5,
  cardHeightMm: 88.9,
  bleedMm: 3,
  dpi: 300,
  paper: 'a4',
  gridBleed: false,
  exportBleed: false,
  exportCopies: false,
  doubleSidedCharacters: false,
  gridGapMm: 0,
  cutMarks: true,
  cardBacks: false,
  backImage: '',
  maxImagePx: 2100,
  licenseLine: '',
  hideBottomLine: false,
  showCardNumbers: false,
  template: 'pacg2e',
  setName: '',
  setIcon: '',
  setIconScale: 100,
  setIconX: 0,
  setIconY: 0,
  setIconRotation: 0,
  setLogo: '',
  setLogoScale: 100,
  setLogoX: 0,
  setLogoY: 0,
  setLogoRotation: 0,
  journalId: '',
}
