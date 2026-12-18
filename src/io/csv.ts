import Papa from 'papaparse'
import type { Card } from '../types'
import { cardFromRecord } from '../cards'
import { backRef, resolveBackRefs } from '../cardBack'
import { isKnownType } from '../cardTypes'
import { formatDeckList } from '../location'
import { formatCharacterDeck } from '../character'
import { formatWildcard } from '../wildcard'
import { formatRoster } from '../roster'
import { formatSpecialTraits } from '../specialTrait'
import { CARD_FIELDS } from './cardFields'

export const CSV_COLUMNS = CARD_FIELDS.map((f) => f.column)

export function parseCsv(text: string): { cards: Card[]; errors: string[] } {
  const res = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
  })
  const errors = res.errors.map((e) => `row ${(e.row ?? 0) + 2}: ${e.message}`)
  const rows = res.data.filter((r) => Object.values(r).some((v) => String(v ?? '').trim()))
  const cards = rows.map(cardFromRecord)
  cards.forEach((c, i) => {
    if (!isKnownType(c.type)) errors.push(`row ${i + 2}: unknown type "${c.type}"`)
  })
  for (const { card, ref } of resolveBackRefs(cards)) errors.push(`row ${cards.indexOf(card) + 2}: no card named "${ref}" for its back`)
  return { cards, errors }
}

export function cardsToCsv(cards: Card[], withIds = false): string {
  const columns = withIds ? [...CSV_COLUMNS, 'id'] : CSV_COLUMNS
  const rows = cards.map((c): Record<string, unknown> => ({
    id: c.id,
    name: c.name,
    type: c.type,
    level: c.level,
    traits: c.traits.join('; '),
    special_traits: formatSpecialTraits(c.specialTraits),
    check_label: c.checkLabel,
    check: c.check,
    powers: c.powers,
    flavor: c.flavor,
    hour: c.hour,
    subtype: c.subtype,
    at_this_location: c.atLocation,
    to_close: c.toClose,
    when_closed: c.whenClosed,
    villain: c.villain,
    list: c.list,
    reward: c.reward,
    deck_list: formatDeckList(c.deck),
    favored_card: c.favoredCard,
    character_deck: formatCharacterDeck(c.characterDeck),
    cohort: c.cohort,
    hand_size: c.handSize,
    proficiencies: c.proficiencies,
    skills: c.skills,
    role_name: c.roleName,
    character: c.character,
    wildcard: formatWildcard(c.wildcard),
    roster: formatRoster(c.roster),
    image: c.image.startsWith('data:') ? '' : c.image,
    image_fit: c.imageFit,
    art_on_paper: c.artOnPaper === null ? '' : c.artOnPaper ? 'yes' : 'no',
    image_scale: c.imageScale,
    image_x: c.imageX,
    image_y: c.imageY,
    image_rotation: c.imageRotation,
    set: c.set,
    set_icon: c.setIcon.startsWith('data:') ? '' : c.setIcon,
    license_line: c.licenseLine,
    count: c.count,
    back: backRef(cards, c),
  }))
  return Papa.unparse({ fields: columns, data: rows.map((r) => columns.map((k) => r[k])) })
}
