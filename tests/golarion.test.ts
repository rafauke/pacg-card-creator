process.env.TZ = 'UTC'

import { describe, expect, it } from 'vitest'
import { golarionDate, HOLIDAYS, holidaysOn } from '../src/golarion'
import { moonPhasesIn, seasonEvent } from '../src/golarionSky'

const names = (y: number, m: number, d: number) => holidaysOn(new Date(y, m - 1, d, 12)).map((h) => h.name)

describe('golarionDate', () => {
  it('maps weekday, month and year to Absalom Reckoning', () => {
    expect(golarionDate(new Date(2026, 11, 22))).toBe('Toilday, 22 Kuthona 4726 AR')
    expect(golarionDate(new Date(2027, 0, 3))).toBe('Sunday, 3 Abadius 4727 AR')
    expect(golarionDate(new Date(2026, 5, 1))).toBe('Moonday, 1 Sarenith 4726 AR')
  })
})

describe('sky', () => {
  it('puts 2026 solstices and equinoxes within an hour of the real ones', () => {
    const near = (a: Date, iso: string) => expect(Math.abs(a.getTime() - Date.parse(iso))).toBeLessThan(3_600_000)
    near(seasonEvent(2026, 'vernal'), '2026-03-20T14:46Z')
    near(seasonEvent(2026, 'summer'), '2026-06-21T08:24Z')
    near(seasonEvent(2026, 'autumnal'), '2026-09-23T00:05Z')
    near(seasonEvent(2026, 'winter'), '2026-12-21T20:50Z')
  })

  it('finds 2026 moons within half an hour of the real ones', () => {
    const near = (list: Date[], iso: string) => expect(Math.min(...list.map((d) => Math.abs(d.getTime() - Date.parse(iso))))).toBeLessThan(1_800_000)
    near(moonPhasesIn(2026, 'full'), '2026-01-03T10:03Z')
    near(moonPhasesIn(2026, 'full'), '2026-12-24T01:28Z')
    near(moonPhasesIn(2026, 'new'), '2026-01-18T19:52Z')
    near(moonPhasesIn(2026, 'new'), '2026-08-12T17:37Z')
    expect(moonPhasesIn(2026, 'full')).toHaveLength(13)
  })
})

describe('holidays', () => {
  it('fixed days', () => {
    expect(names(2026, 1, 1)).toEqual(['New Year', 'Foundation Day', 'Pjallarane Day'])
    expect(names(2026, 8, 16)).toEqual(['Armasse'])
    expect(names(2026, 7, 18)).toEqual(['Kianidi Festival'])
  })

  it('moon days', () => {
    expect(names(2026, 1, 3)).toEqual(['Longnight', 'Mooncall'])
    expect(names(2026, 1, 18)).toContain('Eternal Kiss')
    expect(names(2026, 3, 19)).toContain('Darkest Night')
    expect(names(2026, 7, 29)).toContain('Reefclaw Moon')
    expect(names(2026, 6, 29)).not.toContain('Reefclaw Moon')
    expect(names(2026, 12, 9)).toContain("Blightmother's Eve")
  })

  it('solstices and equinoxes', () => {
    expect(names(2026, 12, 21)).toEqual(expect.arrayContaining(['Days of Wrath', 'Ritual of Stardust', 'Candlemark', 'Crystalhue']))
    expect(names(2026, 12, 22)).toEqual([])
    expect(names(2026, 9, 28)).toContain("The Mirror Poet's Farewell")
    expect(names(2026, 6, 14)).toContain('Blossom Days')
    expect(names(2026, 6, 20)).toContain('Blossom Days')
    expect(names(2026, 6, 21)).not.toContain('Blossom Days')
  })

  it('weekdays of a month', () => {
    expect(names(2026, 2, 26)).toContain('Batul al-Alim')
    expect(names(2026, 9, 2)).toContain('Crabfest')
    expect(names(2026, 9, 10)).toContain('Signing Day')
    expect(names(2026, 9, 6)).toContain('Silverglazer Sunday')
    expect(names(2026, 12, 13)).toContain('Winter Week')
    expect(names(2026, 12, 19)).toContain('Winter Week')
    expect(names(2026, 12, 20)).not.toContain('Winter Week')
  })

  it('leap day only in leap years, Tempest Day on the last day of Calistril', () => {
    expect(names(2028, 2, 29)).toEqual(expect.arrayContaining(['Leap Day', 'Fateless Day', "Tricksters' Triumph", 'Tempest Day']))
    expect(names(2028, 2, 28)).not.toContain('Tempest Day')
    expect(names(2026, 2, 28)).toContain('Tempest Day')
  })

  it('every holiday happens in a leap year', () => {
    const seen = new Set<string>()
    for (let d = new Date(2028, 0, 1, 12); d.getFullYear() === 2028; d.setDate(d.getDate() + 1)) {
      for (const h of holidaysOn(d)) seen.add(`${h.name}|${h.who}`)
    }
    expect(HOLIDAYS.filter((h) => !seen.has(`${h.name}|${h.who}`)).map((h) => h.name)).toEqual([])
  })
})
