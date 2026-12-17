import { resolveTypeId } from './cardTypes'
import type { Card, Settings } from './types'
import { emptyDeck, migrateLocationPowers, parseDeckList } from './location'
import { emptyCharacterDeck, parseCharacterDeck, parseCohort } from './character'
import { emptyWildcard, parseWildcard } from './wildcard'
import { emptyRoster, parseRoster } from './roster'
import { parseSpecialTraits } from './specialTrait'

const ID_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'
const ID_LENGTH = 12

export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ID_LENGTH))
  return Array.from(bytes, (b) => ID_ALPHABET[b & 31]).join('')
}

export function blankCard(overrides: Partial<Card> = {}): Card {
  return {
    id: newId(),
    name: 'New Card',
    type: 'weapon',
    level: '0',
    traits: [],
    specialTraits: [],
    checkLabel: '',
    check: '',
    powers: '',
    flavor: '',
    hour: '',
    subtype: '',
    atLocation: '',
    toClose: '',
    whenClosed: '',
    villain: '',
    list: '',
    reward: '',
    deck: emptyDeck(),
    favoredCard: '',
    handSize: '',
    proficiencies: '',
    skills: '',
    roleName: '',
    characterDeck: emptyCharacterDeck(),
    cohort: '',
    character: '',
    back: '',
    wildcard: emptyWildcard(),
    roster: emptyRoster(),
    image: '',
    imageFit: 'cover',
    artOnPaper: null,
    imageScale: 100,
    imageX: 0,
    imageY: 0,
    imageRotation: 0,
    set: '',
    setIcon: '',
    number: '',
    licenseLine: '',
    count: 1,
    ...overrides,
  }
}

function asString(v: unknown): string {
  if (v === undefined || v === null) return ''
  return String(v)
}

function asOptionalBool(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v
  const s = asString(v).trim().toLowerCase()
  if (['true', 'yes', 'y', '1', 'x'].includes(s)) return true
  if (['false', 'no', 'n', '0'].includes(s)) return false
  return null
}

function asNumber(v: unknown, fallback: number): number {
  const n = parseFloat(asString(v))
  return Number.isFinite(n) ? n : fallback
}

export function splitTraits(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(asString).map((s) => s.trim()).filter(Boolean)
  return asString(v)
    .split(/[;,|]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function unescapeNewlines(s: string): string {
  return s.replace(/\\n/g, '\n')
}

const ALIASES: Record<string, keyof Card> = {
  check_label: 'checkLabel',
  checklabel: 'checkLabel',
  image_fit: 'imageFit',
  imagefit: 'imageFit',
  art_on_paper: 'artOnPaper',
  artonpaper: 'artOnPaper',
  image_transparent: 'artOnPaper',
  imagetransparent: 'artOnPaper',
  image_scale: 'imageScale',
  imagescale: 'imageScale',
  image_x: 'imageX',
  imagex: 'imageX',
  image_y: 'imageY',
  imagey: 'imageY',
  image_rotation: 'imageRotation',
  imagerotation: 'imageRotation',
  image_rotate: 'imageRotation',
  power: 'powers',
  text: 'powers',
  trait: 'traits',
  special_traits: 'specialTraits',
  specialtraits: 'specialTraits',
  special_trait: 'specialTraits',
  specialtrait: 'specialTraits',
  copies: 'count',
  back_card: 'back',
  at_this_location: 'atLocation',
  atthislocation: 'atLocation',
  to_close: 'toClose',
  to_close_or_to_guard: 'toClose',
  when_closed: 'whenClosed',
  when_closing: 'toClose',
  villains: 'villain',
  when_permanently_closed: 'whenClosed',
  deck_list: 'deck',
  decklist: 'deck',
  qty: 'count',
  favored_card: 'favoredCard',
  hand_size: 'handSize',
  role_name: 'roleName',
  rolename: 'roleName',
  handsize: 'handSize',
  favoredcard: 'favoredCard',
  character_deck: 'characterDeck',
  characterdeck: 'characterDeck',
  set_icon: 'setIcon',
  seticon: 'setIcon',
  license_line: 'licenseLine',
  wildcards: 'wildcard',
  wild_card: 'wildcard',
  licenseline: 'licenseLine',
}

export function cardFromRecord(rec: Record<string, unknown>): Card {
  const norm: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(rec)) {
    const key = k.trim()
    const lower = key.toLowerCase()
    norm[ALIASES[lower] ?? (lower in blankCard() ? lower : key)] = v
  }
  const count = parseInt(asString(norm.count), 10)
  const fit = asString(norm.imageFit).toLowerCase()
  return migrateLocationPowers(blankCard({
    id: asString(norm.id) || newId(),
    name: asString(norm.name) || 'Untitled',
    type: resolveTypeId(asString(norm.type)) ?? (asString(norm.type).trim() || 'item'),
    level: asString(norm.level),
    traits: splitTraits(norm.traits),
    specialTraits: parseSpecialTraits(norm.specialTraits, '', norm.specialTraitColor ?? norm.special_trait_color),
    checkLabel: asString(norm.checkLabel),
    check: unescapeNewlines(asString(norm.check)),
    powers: unescapeNewlines(asString(norm.powers)),
    flavor: unescapeNewlines(asString(norm.flavor)),
    hour: unescapeNewlines(asString(norm.hour)),
    subtype: asString(norm.subtype),
    atLocation: unescapeNewlines(asString(norm.atLocation)),
    toClose: unescapeNewlines(asString(norm.toClose)),
    whenClosed: unescapeNewlines(asString(norm.whenClosed)),
    villain: asString(norm.villain),
    list: unescapeNewlines(asString(norm.list)),
    reward: unescapeNewlines(asString(norm.reward)),
    deck: parseDeckList(norm.deck),
    favoredCard: asString(norm.favoredCard),
    handSize: asString(norm.handSize),
    proficiencies: asString(norm.proficiencies),
    skills: unescapeNewlines(asString(norm.skills)),
    roleName: asString(norm.roleName),
    characterDeck: parseCharacterDeck(norm.characterDeck),
    cohort: parseCohort(norm.cohort, norm.characterDeck),
    character: asString(norm.character),
    back: asString(norm.back),
    wildcard: parseWildcard(norm.wildcard),
    roster: parseRoster(norm.roster),
    image: asString(norm.image),
    imageFit: fit === 'contain' ? 'contain' : 'cover',
    artOnPaper: asOptionalBool(norm.artOnPaper),
    imageScale: asNumber(norm.imageScale, 100),
    imageX: asNumber(norm.imageX, 0),
    imageY: asNumber(norm.imageY, 0),
    imageRotation: asNumber(norm.imageRotation, 0),
    set: asString(norm.set),
    setIcon: asString(norm.setIcon),
    number: '',
    licenseLine: asString(norm.licenseLine),
    count: Number.isFinite(count) && count > 0 ? count : 1,
  }))
}

export function numberedCard(card: Card, all: Card[]): Card {
  const position = all.findIndex((c) => c.id === card.id)
  return { ...card, number: `${position + 1}/${all.length}` }
}

export function setMark(card: Card, settings: Pick<Settings, 'setName' | 'setIcon'>): { name: string; icon: string } {
  const name = card.set.trim()
  const icon = card.setIcon.trim()
  return name || icon ? { name, icon } : { name: settings.setName.trim(), icon: settings.setIcon.trim() }
}

export function numberedCards(cards: Card[], all: Card[], show: boolean): Card[] {
  return show ? cards.map((c) => numberedCard(c, all)) : cards
}
