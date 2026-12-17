export const STORY_COLOR_KEYS = ['band', 'accent', 'bar', 'barDark', 'panel', 'paper'] as const

export type StoryColorKey = (typeof STORY_COLOR_KEYS)[number]
export type StoryColors = Partial<Record<StoryColorKey, string>>

export const DEFAULT_STORY_COLORS: Record<StoryColorKey, string> = {
  band: '#74221f',
  accent: '#8c2a1e',
  bar: '#7d2623',
  barDark: '#3a2822',
  panel: '#e6e4e1',
  paper: '#f1e6cc',
}

export const STORY_COLOR_LABELS: Record<StoryColorKey, { label: string; title: string }> = {
  band: { label: 'Page band', title: 'Header and footer band of each page' },
  accent: { label: 'Headings', title: 'Section numbers, headings, links and rules' },
  bar: { label: 'Box bars', title: 'Title bars of boxes and table headers' },
  barDark: { label: 'Banner bars', title: 'Title bars of banners like rewards' },
  panel: { label: 'Box fill', title: 'Background inside boxes and banners' },
  paper: { label: 'Paper', title: 'Page background' },
}

export interface StoryColorPreset {
  name: string
  colors: Record<StoryColorKey, string>
}

export const STORY_COLOR_PRESETS: StoryColorPreset[] = [
  { name: 'Default blue', colors: { ...DEFAULT_STORY_COLORS, band: '#1f3d74', accent: '#1e468c', bar: '#23457d', barDark: '#222b3a' } },
  { name: 'Default green', colors: { ...DEFAULT_STORY_COLORS, band: '#1f5230', accent: '#1e6635', bar: '#235c37', barDark: '#223a2a' } },
  { name: 'Canyon', colors: { band: '#008585', accent: '#913d27', bar: '#c45335', barDark: '#5c8573', panel: '#e6c994', paper: '#fbf2c4' } },
  { name: 'Coral Bay', colors: { band: '#085578', accent: '#085578', bar: '#538085', barDark: '#b4646f', panel: '#e8c6b8', paper: '#faf1e2' } },
  { name: 'Lagoon', colors: { band: '#007896', accent: '#a3292e', bar: '#c43138', barDark: '#3a8692', panel: '#bad2cf', paper: '#f7e0c1' } },
  { name: 'Witchlight', colors: { band: '#3b1370', accent: '#3b1370', bar: '#29733f', barDark: '#031212', panel: '#d8c7e0', paper: '#fbf9ff' } },
  { name: 'Orchard', colors: { band: '#593304', accent: '#8f3a4d', bar: '#c9526c', barDark: '#60836c', panel: '#bad4b5', paper: '#ffdcd1' } },
  { name: 'Winter Coast', colors: { band: '#004367', accent: '#004367', bar: '#4b7e99', barDark: '#141e26', panel: '#cbd8df', paper: '#f3e2bc' } },
  { name: 'Autumn Woods', colors: { band: '#665439', accent: '#705744', bar: '#96745a', barDark: '#717f6b', panel: '#cad9bf', paper: '#ffdebc' } },
  { name: 'Emerald', colors: { band: '#145a76', accent: '#a32733', bar: '#198754', barDark: '#1a252f', panel: '#abd6cc', paper: '#f9e0bc' } },
  { name: 'Morning Mist', colors: { band: '#404e67', accent: '#404e67', bar: '#61769d', barDark: '#404e67', panel: '#b8e0d4', paper: '#ebf5ef' } },
  { name: 'Grapefruit', colors: { band: '#333333', accent: '#a1463d', bar: '#c9584d', barDark: '#333333', panel: '#cedfff', paper: '#faf8f5' } },
]

const HEX = /^#[0-9a-f]{6}$/i

export function normalizeColors(raw: unknown): StoryColors | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const out: StoryColors = {}
  for (const key of STORY_COLOR_KEYS) {
    const value = r[key]
    if (typeof value === 'string' && HEX.test(value) && value.toLowerCase() !== DEFAULT_STORY_COLORS[key]) out[key] = value.toLowerCase()
  }
  return Object.keys(out).length ? out : undefined
}

export function setStoryColor(colors: StoryColors | undefined, key: StoryColorKey, value: string): StoryColors | undefined {
  return normalizeColors({ ...colors, [key]: value })
}

export function fullColors(colors: StoryColors | undefined): Record<StoryColorKey, string> {
  return { ...DEFAULT_STORY_COLORS, ...colors }
}

export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

export function withPreset(list: StoryColorPreset[], preset: StoryColorPreset): StoryColorPreset[] {
  const at = list.findIndex((p) => sameName(p.name, preset.name))
  return at < 0 ? [...list, preset] : list.map((p, i) => (i === at ? preset : p))
}

export function parsePresets(raw: string | null): StoryColorPreset[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    return data.reduce<StoryColorPreset[]>((list, item) => {
      const name = typeof item?.name === 'string' ? item.name.trim() : ''
      return name ? withPreset(list, { name, colors: fullColors(normalizeColors(item.colors)) }) : list
    }, [])
  } catch {
    return []
  }
}

export function isPresetActive(preset: StoryColorPreset, colors: StoryColors | undefined): boolean {
  return STORY_COLOR_KEYS.every((key) => fullColors(colors)[key] === preset.colors[key])
}

export function storyColorVars(colors: StoryColors | undefined): string {
  if (!colors) return ''
  const vars: string[] = []
  const { band, accent, bar, barDark, panel, paper } = colors
  if (band) vars.push(`--sb-band:${band}`, `--sb-band-dark:color-mix(in srgb, ${band} 64%, black)`)
  if (accent) vars.push(`--sb-accent:${accent}`)
  if (bar) vars.push(`--sb-bar:${bar}`)
  if (barDark) vars.push(`--sb-bar-dark:${barDark}`)
  if (panel) vars.push(`--sb-panel:${panel}`, `--sb-panel-band:color-mix(in srgb, ${panel} 94%, black)`)
  if (paper) vars.push(`--sb-paper:${paper}`, `--sb-paper-edge:color-mix(in srgb, ${paper} 90%, #5a3a10)`)
  return vars.join(';')
}
