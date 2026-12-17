export type SpacingKey = 'letters' | 'words'
export type Spacing = Partial<Record<SpacingKey, number>>

const LIMITS: Record<SpacingKey, number> = { letters: 5, words: 10 }
const CSS_NAMES: Record<SpacingKey, string> = { letters: 'letter-spacing', words: 'word-spacing' }
const KEYS: SpacingKey[] = ['letters', 'words']

const SETTING = String.raw`(?:letters|words)=[-+]?\d+(?:\.\d+)?`
const BRACES = String.raw`\{\s*(${SETTING}(?:\s+${SETTING})*)\s*\}`

export const SPACING_BLOCK = /^:::\s*spacing\b\s*(.*)$/i
export const SPACING_BRACES = new RegExp(BRACES, 'i')
export const SPACING_SPAN = new RegExp(String.raw`\[((?:[^[\]]|\[[ xX]\])+)\]${BRACES}`, 'gi')
export const SPACING_SPAN_CLOSE = new RegExp(String.raw`^\]${BRACES}`, 'i')
export const SPACING_TAIL = new RegExp(String.raw`(^|\s|[^\]\s])${BRACES}\s*$`, 'i')

const clamp = (key: SpacingKey, value: number) => Math.min(LIMITS[key], Math.max(-LIMITS[key], value))

export function parseSpacing(settings: string): Spacing {
  const out: Spacing = {}
  for (const m of settings.matchAll(/\b(letters|words)=([-+]?\d+(?:\.\d+)?)/gi)) {
    const key = m[1].toLowerCase() as SpacingKey
    out[key] = clamp(key, Number(m[2]))
  }
  return out
}

export function formatSpacing(spacing: Spacing): string {
  return KEYS.flatMap((key) => (spacing[key] === undefined ? [] : [`${key}=${spacing[key]}`])).join(' ')
}

export function spacingStyle(spacing: Spacing | undefined): string {
  const css = KEYS.flatMap((key) => {
    const value = spacing?.[key]
    return value === undefined ? [] : [`${CSS_NAMES[key]}:${Number((value / 100).toFixed(4))}em`]
  })
  return css.length ? ` style="${css.join(';')}"` : ''
}

export function nudgeSpacing(spacing: Spacing, key: SpacingKey, step: number): Spacing {
  const { [key]: current = 0, ...rest } = spacing
  const value = Number(clamp(key, current + step).toFixed(2))
  return value ? { ...rest, [key]: value } : rest
}

export function splitTail(text: string): { text: string; spacing: Spacing } {
  const m = text.match(SPACING_TAIL)
  if (!m) return { text, spacing: {} }
  return { text: (text.slice(0, m.index) + m[1]).trimEnd(), spacing: parseSpacing(m[2]) }
}

export function stripSpacing(text: string): string {
  return splitTail(text).text.replace(SPACING_SPAN, '$1')
}
