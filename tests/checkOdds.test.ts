import { describe, expect, it } from 'vitest'
import { diceKeys, formatChance, gradeChance, parseDice, resolveDifficulty, successChance, totalChance } from '../src/checkOdds'
import { parseChecks } from '../src/render/checks'

const chance = (dice: string, difficulty: number) => successChance(parseDice(dice)!, difficulty)

describe('parseDice', () => {
  it('reads dice and bonuses in any order', () => {
    expect(parseDice('1d10+1d8+3')).toEqual({ dice: [10, 8], bonus: 3 })
    expect(parseDice(' 2 + D6 + 2d4 - 1 ')).toEqual({ dice: [6, 4, 4], bonus: 1 })
  })

  it('rejects what it cannot read', () => {
    for (const text of ['', ' ', 'd', '1d8 3', '1d8+', '1d0', '-1d4', '999d6', 'sword']) expect(parseDice(text)).toBeNull()
  })
})

describe('successChance', () => {
  it('counts rolls that meet or beat the difficulty', () => {
    expect(chance('1d6', 4)).toBeCloseTo(1 / 2)
    expect(chance('2d6', 7)).toBeCloseTo(21 / 36)
    expect(chance('1d10+1d8+3', 13)).toBeCloseTo(44 / 80)
    expect(chance('1d8+2', 8)).toBeCloseTo(3 / 8)
  })

  it('is exact at both ends', () => {
    expect(chance('3d6+2', 5)).toBe(1)
    expect(chance('1d4', 5)).toBe(0)
    expect(chance('5', 5)).toBe(1)
  })
})

describe('resolveDifficulty', () => {
  it('adds the adventure number per #', () => {
    expect(resolveDifficulty('13', 3)).toBe(13)
    expect(resolveDifficulty('8 + #', 3)).toBe(11)
    expect(resolveDifficulty('9+##', 3)).toBe(15)
  })

  it('gives up on other text', () => {
    expect(resolveDifficulty('', 1)).toBeNull()
    expect(resolveDifficulty('8 + x', 1)).toBeNull()
  })
})

describe('totalChance', () => {
  it('multiplies checks that must all succeed', () => {
    expect(totalChance(parseChecks('Combat 13\nThen Diplomacy 8'), [0.5, 0.4])).toBeCloseTo(0.2)
    expect(totalChance(parseChecks('Combat 13\nThen Diplomacy 8'), [0.5, null])).toBeNull()
    expect(totalChance(parseChecks('Combat 13\nDiplomacy 8'), [0.5, 0.4])).toBeCloseTo(0.2)
  })

  it('takes the better side of an or', () => {
    expect(totalChance(parseChecks('Combat 13\nor Diplomacy 8'), [0.5, 0.4])).toBe(0.5)
    expect(totalChance(parseChecks('Combat 13\nor Diplomacy 8'), [null, 0.4])).toBe(0.4)
    expect(totalChance(parseChecks('Combat 13\nor Arcane 9\nThen Melee 8'), [0.2, 0.5, 0.5])).toBeCloseTo(0.25)
  })
})

describe('diceKeys', () => {
  it('matches the same skills across cards and keeps repeats apart', () => {
    expect(diceKeys(parseChecks('Melee or Strength 9'))).toEqual(diceKeys(parseChecks('Strength or Melee 5')))
    expect(diceKeys(parseChecks('Combat 9\nThen Combat 12'))).toEqual(['combat', 'combat 2'])
  })
})

describe('formatChance', () => {
  it('only says 0% and 100% when certain', () => {
    expect([0, 0.001, 0.55, 0.999, 1].map(formatChance)).toEqual(['0%', '<1%', '55%', '>99%', '100%'])
  })
})

describe('gradeChance', () => {
  it('changes at 40, 65 and 85 percent as shown', () => {
    const ids = [0, 0.001, 0.394, 0.395, 0.644, 0.65, 0.844, 0.847, 1].map((c) => gradeChance(c).id)
    expect(ids).toEqual(['impossible', 'very-low', 'very-low', 'low', 'low', 'moderate', 'moderate', 'high', 'high'])
  })
})
