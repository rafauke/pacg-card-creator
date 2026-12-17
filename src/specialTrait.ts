export interface SpecialTrait {
  name: string
  color: string
}

export const SPECIAL_TRAITS = [
  { name: 'Loot', color: '#2a2e48' },
  { name: 'Trigger', color: '#e04b4d' },
  { name: 'Story', color: '#7a3b12' },
] as const

export const DEFAULT_SPECIAL_TRAIT_COLOR = SPECIAL_TRAITS[0].color

const HEX_COLOR = /^#[0-9a-f]{6}$/i

export function specialTraitColor({ name, color }: SpecialTrait): string {
  if (color.trim()) return color.trim()
  const preset = SPECIAL_TRAITS.find((s) => s.name.toLowerCase() === name.trim().toLowerCase())
  return preset?.color ?? DEFAULT_SPECIAL_TRAIT_COLOR
}

function parseEntry(text: string): SpecialTrait {
  const words = text.trim().split(/\s+/)
  const last = words[words.length - 1] ?? ''
  if (words.length > 1 && HEX_COLOR.test(last)) return { name: words.slice(0, -1).join(' '), color: last.toLowerCase() }
  return { name: text.trim(), color: '' }
}

export function parseSpecialTraits(value: unknown, legacyName?: unknown, legacyColor?: unknown): SpecialTrait[] {
  const list = Array.isArray(value)
    ? value.map((v) => (typeof v === 'string' ? parseEntry(v) : { name: String(v?.name ?? '').trim(), color: String(v?.color ?? '').trim() }))
    : String(value ?? '').split(/[;|]/).map(parseEntry)
  const legacy = String(legacyName ?? '').trim()
  const color = String(legacyColor ?? '').trim()
  if (legacy) list.unshift({ name: legacy, color })
  else if (color && list[0] && !list[0].color) list[0] = { ...list[0], color }
  return list.filter((s) => s.name)
}

export function formatSpecialTraits(list: SpecialTrait[]): string {
  return list.map((s) => (s.color ? `${s.name} ${s.color}` : s.name)).join('; ')
}
