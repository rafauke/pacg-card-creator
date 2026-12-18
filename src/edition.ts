import { blankCard } from './cards'
import { getTypeDef, importedType, isInEdition, isKnownType, type Edition } from './cardTypes'
import { singleCountDeck } from './location'
import type { Card } from './types'

export function importedCard(card: Card, edition: Edition): Card {
  const type = importedType(card.type, edition)
  const deck = edition === '1e' && getTypeDef(type).id === 'location' ? singleCountDeck(card.deck) : card.deck
  return { ...card, type, deck }
}

export const EDITION_NAMES: Record<Edition, string> = { '1e': 'first edition', '2e': 'second edition' }

export function cardsForEdition(cards: Card[], edition: Edition, fileEdition: Edition = edition): Card[] {
  const converted = cards.map((c) => importedCard(c, edition))
  if (fileEdition !== edition || converted.some((c) => isKnownType(c.type) && !isInEdition(c.type, edition))) {
    const other = edition === '1e' ? '2e' : '1e'
    throw new Error(`it has ${EDITION_NAMES[other]} cards, and this set is ${EDITION_NAMES[edition]}`)
  }
  return converted
}

const ENDS_WITH_CLOSING = /^\W*(no effect|on closing)\b/i

const BACK_SIDES: Record<string, string> = {
  location: 'location-back',
  scenario: 'scenario-back',
  adventure: 'adventure-back',
  'adventure-path': 'adventure-path-back',
}

export function backSideType(type: string, edition: Edition): string | null {
  return edition === '1e' ? (BACK_SIDES[getTypeDef(type).id] ?? null) : null
}

export function isBackSide(type: string): boolean {
  return Object.values(BACK_SIDES).includes(getTypeDef(type).id)
}

export function backSideFor(front: Card): Card {
  return blankCard({
    type: BACK_SIDES[getTypeDef(front.type).id] ?? front.type,
    name: front.name,
    level: front.level,
    flavor: front.flavor,
    whenClosed: ENDS_WITH_CLOSING.test(front.whenClosed) ? '' : front.whenClosed,
    image: front.image,
    imageScale: front.imageScale,
    imageX: front.imageX,
    imageY: front.imageY,
    imageRotation: front.imageRotation,
    imageMirror: front.imageMirror,
    set: front.set,
    setIcon: front.setIcon,
  })
}
