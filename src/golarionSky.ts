const UNIX_EPOCH_JD = 2440587.5
const DAY_MS = 86_400_000
const RAD = Math.PI / 180

export type SeasonEvent = 'vernal' | 'summer' | 'autumnal' | 'winter'
export type MoonPhase = 'new' | 'full'

function fromJulianDay(jd: number): Date {
  return new Date((jd - UNIX_EPOCH_JD) * DAY_MS)
}

const SEASON_TERMS: Record<SeasonEvent, number[]> = {
  vernal: [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057],
  summer: [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.0003],
  autumnal: [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078],
  winter: [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032],
}

export function seasonEvent(year: number, event: SeasonEvent): Date {
  const y = (year - 2000) / 1000
  const jd = SEASON_TERMS[event].reduce((sum, c, i) => sum + c * y ** i, 0)
  return fromJulianDay(jd)
}

const NEW_MOON_TERMS = [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208, -0.00111, -0.00057, 0.00056, -0.00042, 0.00042, 0.00038, -0.00024, -0.00017]
const FULL_MOON_TERMS = [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209, -0.00111, -0.00057, 0.00056, -0.00042, 0.00042, 0.00038, -0.00024, -0.00017]

function moonPhaseAt(k: number, phase: MoonPhase): Date {
  const t = k / 1236.85
  const jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * t ** 2 - 0.00000015 * t ** 3 + 0.00000000073 * t ** 4
  const e = 1 - 0.002516 * t - 0.0000074 * t ** 2
  const m = (2.5534 + 29.1053567 * k - 0.0000014 * t ** 2 - 0.00000011 * t ** 3) * RAD
  const mp = (201.5643 + 385.81693528 * k + 0.0107582 * t ** 2 + 0.00001238 * t ** 3 - 0.000000058 * t ** 4) * RAD
  const f = (160.7108 + 390.67050284 * k - 0.0016118 * t ** 2 - 0.00000227 * t ** 3 + 0.000000011 * t ** 4) * RAD
  const omega = (124.7746 - 1.56375588 * k + 0.0020672 * t ** 2 + 0.00000215 * t ** 3) * RAD
  const sines = [
    Math.sin(mp),
    e * Math.sin(m),
    Math.sin(2 * mp),
    Math.sin(2 * f),
    e * Math.sin(mp - m),
    e * Math.sin(mp + m),
    e * e * Math.sin(2 * m),
    Math.sin(mp - 2 * f),
    Math.sin(mp + 2 * f),
    e * Math.sin(2 * mp + m),
    Math.sin(3 * mp),
    e * Math.sin(m + 2 * f),
    e * Math.sin(m - 2 * f),
    e * Math.sin(2 * mp - m),
    Math.sin(omega),
  ]
  const terms = phase === 'new' ? NEW_MOON_TERMS : FULL_MOON_TERMS
  return fromJulianDay(jde + sines.reduce((sum, s, i) => sum + s * terms[i], 0))
}

export function moonPhasesIn(year: number, phase: MoonPhase): Date[] {
  const offset = phase === 'new' ? 0 : 0.5
  const firstK = Math.floor((year - 2000) * 12.3685) - 2
  const phases: Date[] = []
  for (let k = firstK; k < firstK + 17; k++) {
    const at = moonPhaseAt(k + offset, phase)
    if (at.getFullYear() === year) phases.push(at)
  }
  return phases
}
