import type { Card } from './types'
import { getTypeDef, type Edition } from './cardTypes'
import { CHARACTER_DECK_TYPES, deckCounts, parseHandSize, parseSkills } from './character'

export interface BalanceCheck {
  label: string
  value: number
  target: number
  atMost: boolean
  ok: boolean
}

export interface CardBalance {
  card: Card
  checks: BalanceCheck[]
}

function exactly(label: string, value: number, target: number): BalanceCheck {
  return { label, value, target, atMost: false, ok: value === target }
}

function atMost(label: string, value: number, target: number): BalanceCheck {
  return { label, value, target, atMost: true, ok: value <= target }
}

function sum(values: number[]): number {
  return values.reduce((total, v) => total + v, 0)
}

export function powerFeats(card: Card): number {
  const boxes = `${card.proficiencies}\n${card.powers}`.match(/\[ ?\]/g) ?? []
  return parseHandSize(card.handSize).feats.length + boxes.length
}

function frontChecks(card: Card): BalanceCheck[] {
  const counts = CHARACTER_DECK_TYPES.map((t) => deckCounts(card.characterDeck[t]))
  return [
    exactly('Cards in deck', sum(counts.map(([count]) => Number.parseInt(count ?? '', 10) || 0)), 15),
    exactly('Card feats', sum(counts.map((c) => Math.max(0, c.length - 1))), 10),
  ]
}

function skillsChecks(card: Card, edition: Edition): BalanceCheck[] {
  const attributes = parseSkills(card.skills)
  const dice = attributes.map((a) => Number(a.die.slice(1)))
  return [
    edition === '1e' ? atMost('d4 skills', dice.filter((d) => d === 4).length, 1) : exactly('Sum of skill dice', sum(dice), 42),
    atMost('d12 skills', dice.filter((d) => d === 12).length, 1),
    atMost('Skill modifiers', sum(attributes.map((a) => a.skills.length)), 5),
    exactly('Skill feats', sum(attributes.map((a) => a.feats.length)), 15),
    exactly('Power feats', powerFeats(card), 4),
  ]
}

function checksFor(card: Card, edition: Edition): BalanceCheck[] {
  const type = getTypeDef(card.type).id
  if (type === 'character-front') return frontChecks(card)
  if (type === 'character-skills') return skillsChecks(card, edition)
  if (type === 'character-role') return [exactly('Power feats', powerFeats(card), 12)]
  return []
}

export function characterBalance(members: Card[], edition: Edition = '2e'): CardBalance[] {
  return members.map((card) => ({ card, checks: checksFor(card, edition) })).filter((b) => b.checks.length > 0)
}
