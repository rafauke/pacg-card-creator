import { moonPhasesIn, seasonEvent, type MoonPhase, type SeasonEvent } from './golarionSky'

const MONTHS = ['Abadius', 'Calistril', 'Pharast', 'Gozran', 'Desnus', 'Sarenith', 'Erastus', 'Arodus', 'Rova', 'Lamashan', 'Neth', 'Kuthona']
const WEEKDAYS = ['Sunday', 'Moonday', 'Toilday', 'Wealday', 'Oathday', 'Fireday', 'Starday']
const ABSALOM_RECKONING_OFFSET = 2700

export function golarionDate(date: Date): string {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear() + ABSALOM_RECKONING_OFFSET} AR`
}

const [ABADIUS, CALISTRIL, PHARAST, GOZRAN, DESNUS, SARENITH, ERASTUS, ARODUS, ROVA, LAMASHAN, NETH, KUTHONA] = MONTHS.keys()
const [SUNDAY, MOONDAY, , WEALDAY, OATHDAY, , STARDAY] = WEEKDAYS.keys()

type DayTest = (date: Date) => boolean

export type Holiday = { name: string; who: string; on: DayTest; wiki?: string | null }

const DAY_MS = 86_400_000

function dayNumber(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS)
}

function sameDay(a: Date, b: Date): boolean {
  return dayNumber(a) === dayNumber(b)
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function fixed(month: number, day: number, lastDay = day): DayTest {
  return (d) => d.getMonth() === month && d.getDate() >= day && d.getDate() <= lastDay
}

function wholeMonth(month: number): DayTest {
  return (d) => d.getMonth() === month
}

function lastDayOf(month: number): DayTest {
  return (d) => d.getMonth() === month && d.getDate() === daysInMonth(d.getFullYear(), month)
}

function nthWeekday(month: number, weekday: number, nth: number): DayTest {
  return (d) => {
    if (d.getMonth() !== month || d.getDay() !== weekday) return false
    if (nth > 0) return Math.ceil(d.getDate() / 7) === nth
    return d.getDate() + 7 > daysInMonth(d.getFullYear(), month)
  }
}

function anyOf(...tests: DayTest[]): DayTest {
  return (d) => tests.some((test) => test(d))
}

const seasonCache = new Map<string, Date>()

function seasonDay(year: number, event: SeasonEvent): Date {
  const key = `${year}-${event}`
  if (!seasonCache.has(key)) seasonCache.set(key, seasonEvent(year, event))
  return seasonCache.get(key)!
}

function season(event: SeasonEvent, offset = 0, length = 1): DayTest {
  return (d) => {
    const days = dayNumber(d) - dayNumber(seasonDay(d.getFullYear(), event))
    return days >= offset && days < offset + length
  }
}

const moonCache = new Map<string, Date[]>()

function moons(year: number, phase: MoonPhase): Date[] {
  const key = `${year}-${phase}`
  if (!moonCache.has(key)) moonCache.set(key, moonPhasesIn(year, phase))
  return moonCache.get(key)!
}

function moonsWhere(phase: MoonPhase, pick: (phases: Date[], year: number) => Date[]): DayTest {
  return (d) => pick(moons(d.getFullYear(), phase), d.getFullYear()).some((m) => sameDay(m, d))
}

function moonIn(phase: MoonPhase, month: number, which: 'first' | 'all' = 'first'): DayTest {
  return moonsWhere(phase, (phases) => {
    const inMonth = phases.filter((m) => m.getMonth() === month)
    return which === 'first' ? inMonth.slice(0, 1) : inMonth
  })
}

const everyFullMoon: DayTest = moonsWhere('full', (phases) => phases)
const firstNewMoonOfYear: DayTest = moonsWhere('new', (phases) => phases.slice(0, 1))
const lastNewMoonOfYear: DayTest = moonsWhere('new', (phases) => phases.slice(-1))
const lastNewMoonBeforeSpring: DayTest = moonsWhere('new', (phases, year) => {
  const equinox = dayNumber(seasonDay(year, 'vernal'))
  return phases.filter((m) => dayNumber(m) < equinox).slice(-1)
})
const secondFullMoonOfSummer: DayTest = moonsWhere('full', (phases) => phases.filter((m) => m.getMonth() >= SARENITH && m.getMonth() <= ARODUS).slice(1, 2))

function winterWeek(d: Date): boolean {
  if (d.getMonth() !== KUTHONA) return false
  const firstSunday = 1 + ((7 - new Date(d.getFullYear(), KUTHONA, 1).getDay()) % 7)
  const secondSunday = firstSunday + 7
  return d.getDate() >= secondSunday && d.getDate() <= secondSunday + 6
}

const allSeasonEvents = anyOf(season('vernal'), season('summer'), season('autumnal'), season('winter'))

export const HOLIDAYS: Holiday[] = [
  { name: 'New Year', who: '', on: fixed(ABADIUS, 1), wiki: null },
  { name: 'Foundation Day', who: 'Absalom, Milani', on: fixed(ABADIUS, 1) },
  { name: 'Pjallarane Day', who: 'Irrisen', on: fixed(ABADIUS, 1) },
  { name: 'Eternal Kiss', who: 'Zon-Kuthon', on: firstNewMoonOfYear },
  { name: 'Longnight', who: '', on: moonIn('full', ABADIUS) },
  { name: 'Mooncall', who: 'Camazotz', on: everyFullMoon },
  { name: 'Vault Day', who: 'Abadar', on: fixed(ABADIUS, 6) },
  { name: "Founder's Day", who: 'Linvarre', on: fixed(ABADIUS, 7) },
  { name: 'Ascension Day', who: 'Arazni', on: fixed(ABADIUS, 11), wiki: 'Holidays and festivals' },
  { name: "Ruby Prince's Birthday", who: 'Osirion', on: fixed(ABADIUS, 20) },

  { name: 'Benga', who: 'Minata', on: wholeMonth(CALISTRIL) },
  { name: 'Ritual of the Whip Sting', who: 'Calistria', on: fixed(CALISTRIL, 1) },
  { name: 'Merrymead', who: 'Druma, Cayden Cailean', on: fixed(CALISTRIL, 2) },
  { name: 'Feast of Vigor', who: 'Calistria', on: fixed(CALISTRIL, 14) },
  { name: "King Eodred II's Birthday", who: 'Korvosa', on: fixed(CALISTRIL, 16) },
  { name: 'Loyalty Day', who: 'Cheliax, Asmodeus', on: fixed(CALISTRIL, 19) },
  { name: 'Leap Day', who: '', on: fixed(CALISTRIL, 29) },
  { name: 'Fateless Day', who: 'Mahathallah', on: fixed(CALISTRIL, 29) },
  { name: "Tricksters' Triumph", who: 'Calistria', on: fixed(CALISTRIL, 29) },
  { name: 'Batul al-Alim', who: 'Qadira', on: nthWeekday(CALISTRIL, OATHDAY, -1), wiki: 'Batul al-Alim (holiday)' },
  { name: 'Tempest Day', who: 'Bloodcove', on: lastDayOf(CALISTRIL) },

  { name: 'Darkest Night', who: 'Tsukiyo', on: lastNewMoonBeforeSpring },
  { name: 'Golemwalk Parade', who: 'Magnimar', on: nthWeekday(PHARAST, SUNDAY, 1) },
  { name: 'Vernal Carpentry Court', who: 'Andoran', on: fixed(PHARAST, 1, 15) },
  { name: 'Day of Bones', who: 'Pharasma', on: fixed(PHARAST, 5) },
  { name: 'Sable Company Founding Day', who: 'Korvosa', on: fixed(PHARAST, 6) },
  { name: 'Night of Tears', who: 'Solku', on: fixed(PHARAST, 7) },
  { name: 'Kaliashahrim', who: 'Qadira', on: fixed(PHARAST, 13) },
  { name: 'Mourningfell', who: 'Arazni, Iomedae', on: fixed(PHARAST, 20) },
  { name: 'Conquest Day', who: 'Nex', on: fixed(PHARAST, 26) },
  { name: 'Days of Wrath', who: 'Cheliax, Asmodeus', on: allSeasonEvents },
  { name: 'Firstbloom', who: 'Gozreh', on: season('vernal') },
  { name: 'First Cut', who: "Falcon's Hollow", on: season('vernal') },
  { name: 'Planting Week', who: 'Erastil', on: season('vernal') },

  { name: 'Currentseve', who: 'Gozreh', on: fixed(GOZRAN, 7) },
  { name: 'Taxfest', who: 'Abadar, Brigh', on: fixed(GOZRAN, 15) },
  { name: 'Wrights of Augustana', who: 'Andoran, Brigh', on: fixed(GOZRAN, 16, 30) },
  { name: 'Find of the Cayhound', who: 'Cayden Cailean', on: fixed(GOZRAN, 24) },
  { name: 'Gala of Sails', who: 'Absalom', on: fixed(GOZRAN, 27) },

  { name: 'Remembrance Moon', who: 'Iomedae, Lastwall, Ustalav', on: moonIn('full', DESNUS) },
  { name: 'Ascendance Night', who: 'Norgorber', on: fixed(DESNUS, 2) },
  { name: 'Azvadeva Dejal', who: 'Gruhastha', on: fixed(DESNUS, 3) },
  { name: 'Old-Mage Day', who: 'Nantambu', on: fixed(DESNUS, 13) },
  { name: 'Suha-Suha', who: 'Minata', on: fixed(DESNUS, 15) },
  { name: 'Angel Day', who: 'Magnimar', on: fixed(DESNUS, 31) },
  { name: 'Apprentice Appreciation Day', who: 'Nethys', on: fixed(DESNUS, 31) },
  { name: 'Goblin Flea Market', who: 'Andoran', on: anyOf(nthWeekday(DESNUS, SUNDAY, -1), nthWeekday(SARENITH, SUNDAY, -1), nthWeekday(ERASTUS, SUNDAY, -1)) },
  { name: 'Breaching Festival', who: 'Korvosa', on: nthWeekday(DESNUS, SUNDAY, -1) },

  { name: 'First day of summer', who: 'Sarenrae', on: fixed(SARENITH, 1), wiki: null },
  { name: "Wanderer's Escape", who: 'Apsu', on: fixed(SARENITH, 1) },
  { name: "Admiral's Advent", who: 'Bloodcove', on: fixed(SARENITH, 1), wiki: null },
  { name: 'Day of Destiny Festival', who: 'Korvosa', on: fixed(SARENITH, 3) },
  { name: 'Liberty Day', who: 'Andoran, Milani', on: fixed(SARENITH, 3) },
  { name: 'Burning Blades', who: 'Sarenrae', on: fixed(SARENITH, 10) },
  { name: 'Darkness Eternal', who: 'Asmodeus', on: fixed(SARENITH, 10) },
  { name: 'Talon Tag', who: 'Andoran', on: fixed(SARENITH, 21) },
  { name: 'Riverwind Festival', who: 'Korvosa', on: fixed(SARENITH, 22) },
  { name: 'Blossom Days', who: 'Jolizpan, Xopatl', on: season('summer', -7, 7) },
  { name: 'Festival of the Ruling Sun', who: 'Shizuru', on: season('summer') },
  { name: "Founder's Folly", who: 'Ular Kel', on: season('summer') },
  { name: 'Harvest Bounty Festival', who: 'Segada', on: season('summer') },
  { name: 'Longwalk', who: 'Grandmother Spider, Nurvatcha', on: season('summer') },
  { name: 'Ritual of Stardust', who: 'Desna', on: anyOf(season('summer'), season('winter')) },
  { name: 'Runefeast', who: 'Magrim', on: season('summer') },
  { name: 'Sunwrought Festival', who: 'Sarenrae, Brigh', on: season('summer') },

  { name: 'Archerfeast', who: 'Erastil', on: fixed(ERASTUS, 3) },
  { name: 'Founding Festival', who: 'Korvosa', on: fixed(ERASTUS, 14) },
  { name: 'Kianidi Festival', who: 'Garundi', on: fixed(ERASTUS, 15, 21) },
  { name: 'Burning Night', who: 'Razmiran', on: fixed(ERASTUS, 17) },

  { name: "Inheritor's Ascendance", who: 'Iomedae', on: fixed(ARODUS, 1) },
  { name: 'Crusader Memorial Day', who: 'Mendev', on: fixed(ARODUS, 6) },
  { name: 'Day of Silenced Whispers', who: 'Ustalav', on: fixed(ARODUS, 9) },
  { name: 'Founding Day', who: 'Ilsurian', on: fixed(ARODUS, 10) },
  { name: 'Armasse', who: 'Aroden, Iomedae, Milani', on: fixed(ARODUS, 16) },
  { name: "Saint Alika's Birthday", who: 'Korvosa', on: fixed(ARODUS, 31) },
  { name: 'Last day of summer', who: 'Sarenrae', on: fixed(ARODUS, 31), wiki: null },
  { name: 'Silverglazer Sunday', who: 'Andoran', on: anyOf(nthWeekday(ARODUS, SUNDAY, -1), nthWeekday(ROVA, SUNDAY, 1)) },
  { name: 'Reefclaw Moon', who: 'Besmara', on: secondFullMoonOfSummer },

  { name: 'Crabfest', who: 'Korvosa', on: nthWeekday(ROVA, WEALDAY, 1) },
  { name: 'Signing Day', who: 'Andoran, Cheliax, Galt, Isger', on: nthWeekday(ROVA, OATHDAY, 2) },
  { name: 'Day of Bargained Ascension', who: 'Nivi Rhombodazzle', on: moonIn('new', ROVA) },
  { name: 'Start of Classes', who: 'Acadamae, Arcanamirium, College of Mysteries, Clockwork Cathedral', on: fixed(ROVA, 6), wiki: null },
  { name: 'Autumnal Carpentry Court', who: 'Andoran', on: fixed(ROVA, 16, 30) },
  { name: 'Day of the Inheritor', who: 'Iomedae', on: fixed(ROVA, 19) },
  { name: 'Feast of Szurpada', who: 'Irrisen', on: fixed(ROVA, 26) },
  { name: 'Day of Sundering', who: 'Ydersius', on: fixed(ROVA, 29) },
  { name: "Festival of Night's Return", who: 'Nidal', on: season('autumnal') },
  { name: 'Harvest Feast', who: 'Erastil', on: season('autumnal') },
  { name: 'Swallowtail Festival', who: 'Desna', on: season('autumnal') },
  { name: 'Waning Light Festival', who: 'Segada', on: season('autumnal') },
  { name: "The Mirror Poet's Farewell", who: 'Hei Feng', on: season('autumnal', 5), wiki: null },

  { name: 'Admani Upastuti', who: 'Jalmeray, Vudra', on: moonIn('full', LAMASHAN) },
  { name: 'Ascendance Day', who: 'Iomedae', on: fixed(LAMASHAN, 6) },
  { name: 'Harvest Feast', who: 'Pharasma', on: nthWeekday(LAMASHAN, MOONDAY, 2) },
  { name: 'Kraken Carnival', who: 'Absalom', on: fixed(LAMASHAN, 15) },
  { name: 'The Feast of the Survivors', who: 'Zon-Kuthon, Nidal', on: nthWeekday(LAMASHAN, MOONDAY, 3) },
  { name: 'Bastion Day', who: 'Solku', on: fixed(LAMASHAN, 19, 20) },
  { name: 'Jestercap', who: 'Andoran, Druma, Taldor', on: fixed(LAMASHAN, 27) },
  { name: 'Allbirth', who: 'Lamashtu', on: fixed(LAMASHAN, 30) },
  { name: 'Festival of the Witch', who: 'Irrisen', on: fixed(LAMASHAN, 30) },
  { name: 'Tamung', who: 'Minata', on: nthWeekday(LAMASHAN, SUNDAY, -1) },

  { name: 'Festival of the Making and Breaking', who: 'Nethys', on: nthWeekday(NETH, STARDAY, 1) },
  { name: 'Independence Day', who: 'Galt', on: fixed(NETH, 5), wiki: null },
  { name: 'Seven Veils', who: 'Sivanah', on: fixed(NETH, 7) },
  { name: 'Abjurant Day', who: 'Nethys', on: fixed(NETH, 8) },
  { name: 'Great Fire Remembrance', who: 'Korvosa', on: fixed(NETH, 13) },
  { name: 'Even-Tongued Day', who: 'Cheliax, Asmodeus, Milani', on: fixed(NETH, 14) },
  { name: 'Evoking Day', who: 'Nethys', on: fixed(NETH, 18) },
  { name: 'Baptism of Ice', who: 'Irrisen', on: fixed(NETH, 24, 30) },
  { name: 'Transmutatum', who: 'Nethys', on: fixed(NETH, 28) },

  { name: 'Time of Reminiscence', who: 'Apsu', on: fixed(KUTHONA, 1) },
  { name: 'The Shadowchaining', who: 'Zon-Kuthon, Nidal', on: fixed(KUTHONA, 1) },
  { name: 'Pseudodragon Festival', who: 'Korvosa', on: fixed(KUTHONA, 7) },
  { name: 'Winter Week', who: '', on: winterWeek },
  { name: 'Ascension Day', who: 'Cayden Cailean', on: fixed(KUTHONA, 11) },
  { name: 'Day of Order', who: 'Asmodeus', on: fixed(KUTHONA, 11) },
  { name: 'Winterbloom', who: 'Naderi', on: fixed(KUTHONA, 15) },
  { name: 'Bloodletting Night', who: 'Camazotz', on: season('winter') },
  { name: 'Candlemark', who: 'Sarenrae', on: season('winter') },
  { name: 'Crystalhue', who: 'Shelyn', on: season('winter') },
  { name: 'Long Dark Night', who: 'Segada', on: season('winter') },
  { name: 'Grand Day of Independence', who: 'Linvarre', on: fixed(KUTHONA, 23) },
  { name: 'Blightmother\'s Eve', who: 'Gyronna', on: lastNewMoonOfYear },
  { name: 'The Final Day', who: 'Groetus', on: fixed(KUTHONA, 31), wiki: 'Final Day' },
  { name: 'Night of the Pale', who: '', on: fixed(KUTHONA, 31) },
  { name: 'Turning Day', who: 'Alseta', on: fixed(KUTHONA, 31) },
]

export function holidaysOn(date: Date): Holiday[] {
  return HOLIDAYS.filter((h) => h.on(date))
}

const WIKI = 'https://pathfinderwiki.com/wiki/'

export function holidayWikiUrl(h: Holiday): string | null {
  if (h.wiki === null) return null
  return WIKI + encodeURIComponent((h.wiki ?? h.name).replaceAll(' ', '_'))
}

export function golarionDayMonth(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function golarionWeekday(date: Date): string {
  return WEEKDAYS[date.getDay()]
}

export type HolidayDay = { date: Date; holidays: Holiday[] }

export function upcomingHolidays(from: Date, count: number, maxDays = 120): HolidayDay[] {
  const days: HolidayDay[] = []
  let found = 0
  for (let i = 1; i <= maxDays && found < count; i++) {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12)
    const dayBefore = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, 12)
    const holidays = holidaysOn(date).filter((h) => !h.on(dayBefore))
    if (!holidays.length) continue
    days.push({ date, holidays })
    found += holidays.length
  }
  return days
}
