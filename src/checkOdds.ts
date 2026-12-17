import type { ParsedCheck } from './render/checks'

export interface DiceRoll {
  dice: number[]
  bonus: number
}

const MAX_DICE = 50
const MAX_SIDES = 100

export function parseDice(text: string): DiceRoll | null {
  const term = /\s*([+-]?)\s*(?:(\d*)d(\d+)|(\d+))\s*/iy
  const roll: DiceRoll = { dice: [], bonus: 0 }
  if (!text.trim()) return null
  while (term.lastIndex < text.length) {
    const isFirst = term.lastIndex === 0
    const m = term.exec(text)
    if (!m) return null
    const [, sign, count, sides, flat] = m
    if (!isFirst && !sign) return null
    if (flat) {
      roll.bonus += sign === '-' ? -Number(flat) : Number(flat)
      continue
    }
    const amount = count ? Number(count) : 1
    const size = Number(sides)
    if (sign === '-' || size < 1 || size > MAX_SIDES || roll.dice.length + amount > MAX_DICE) return null
    roll.dice.push(...Array<number>(amount).fill(size))
  }
  return roll
}

function totalChances(dice: number[]): number[] {
  return dice.reduce<number[]>((chances, sides) => {
    const next = Array<number>(chances.length + sides).fill(0)
    chances.forEach((chance, total) => {
      for (let face = 1; face <= sides; face++) next[total + face] += chance / sides
    })
    return next
  }, [1])
}

export function successChance({ dice, bonus }: DiceRoll, difficulty: number): number {
  const needed = difficulty - bonus
  const highest = dice.reduce((sum, sides) => sum + sides, 0)
  if (needed <= dice.length) return 1
  if (needed > highest) return 0
  return totalChances(dice).slice(needed).reduce((sum, chance) => sum + chance, 0)
}

export function resolveDifficulty(difficulty: string, adventure: number): number | null {
  let total = 0
  for (const part of difficulty.split('+').map((p) => p.trim())) {
    if (/^\d+$/.test(part)) total += Number(part)
    else if (/^#+$/.test(part)) total += part.length * adventure
    else return null
  }
  return total
}

export function diceKeys(checks: ParsedCheck[]): string[] {
  const seen = new Map<string, number>()
  return checks.map((check) => {
    const skills = check.skills.map((s) => s.toLowerCase()).sort().join(' or ')
    const nth = (seen.get(skills) ?? 0) + 1
    seen.set(skills, nth)
    return nth === 1 ? skills : `${skills} ${nth}`
  })
}

export function needsSeveralChecks(checks: ParsedCheck[]): boolean {
  return checks.slice(1).some(startsNextStep)
}

function startsNextStep(check: ParsedCheck): boolean {
  return check.connector !== 'OR'
}

export function totalChance(checks: ParsedCheck[], chances: (number | null)[]): number | null {
  const steps: (number | null)[] = []
  checks.forEach((check, i) => {
    const chance = chances[i]
    if (i === 0 || startsNextStep(check)) steps.push(chance)
    else if (chance !== null) steps[steps.length - 1] = Math.max(steps[steps.length - 1] ?? 0, chance)
  })
  if (!steps.length) return null
  return steps.reduce((total, chance) => (total === null || chance === null ? null : total * chance), 1)
}

function shownPercent(chance: number): number {
  return Math.round(chance * 100)
}

export function formatChance(chance: number): string {
  if (chance > 0 && chance < 0.01) return '<1%'
  if (chance < 1 && chance > 0.99) return '>99%'
  return `${shownPercent(chance)}%`
}

export interface ChanceGrade {
  id: 'high' | 'moderate' | 'low' | 'very-low' | 'impossible'
  label: string
}

export function gradeChance(chance: number): ChanceGrade {
  const percent = shownPercent(chance)
  if (chance === 0) return { id: 'impossible', label: 'Impossible' }
  if (percent >= 85) return { id: 'high', label: 'High chance' }
  if (percent >= 65) return { id: 'moderate', label: 'Moderate chance' }
  if (percent >= 40) return { id: 'low', label: 'Low chance' }
  return { id: 'very-low', label: 'Very low chance' }
}
