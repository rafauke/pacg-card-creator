import { describe, expect, it } from 'vitest'
import { DEFAULT_STORY_COLORS, STORY_COLOR_PRESETS, isPresetActive, normalizeColors, parsePresets, setStoryColor, storyColorVars, withPreset } from '../src/storybook/colors'
import { normalizeStorybook } from '../src/storybook/file'
import { pageMarkup } from '../src/storybook/markdown'

const page = { kind: 'page' as const, header: 'Head', html: '<p>x</p>', startLine: 0 }

describe('storybook colors', () => {
  it('keeps only valid colors that differ from the default', () => {
    expect(normalizeColors({ band: '#1F6B2A', accent: 'red', bar: '#7d2623', paper: 3 })).toEqual({ band: '#1f6b2a' })
    expect(normalizeColors({ bar: '#7d2623' })).toBeUndefined()
  })

  it('drops a color set back to the default', () => {
    expect(setStoryColor({ band: '#112233', bar: '#223344' }, 'band', '#74221f')).toEqual({ bar: '#223344' })
    expect(setStoryColor({ band: '#112233' }, 'band', '#74221f')).toBeUndefined()
  })

  it('round-trips through settings', () => {
    expect(normalizeStorybook({ markdown: '', settings: { colors: { bar: '#2040a0' } } })?.settings.colors).toEqual({ bar: '#2040a0' })
    expect(normalizeStorybook({ markdown: '', settings: {} })?.settings).not.toHaveProperty('colors')
  })

  it('puts the colors on the page, but not in low ink', () => {
    const colors = { band: '#1f6b2a', bar: '#2040a0' }
    expect(storyColorVars(colors)).toContain('--sb-band:#1f6b2a')
    expect(pageMarkup(page, 0, { lowInk: false, layout: 'single', colors })).toContain('style="--sb-band:#1f6b2a;')
    expect(pageMarkup(page, 0, { lowInk: true, layout: 'single', colors })).not.toContain('style=')
    expect(pageMarkup(page, 0, { lowInk: false, layout: 'single' })).not.toContain('style=')
  })
})

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

describe('color presets', () => {
  it('survive saving and show as picked', () => {
    for (const preset of STORY_COLOR_PRESETS) {
      expect({ ...DEFAULT_STORY_COLORS, ...normalizeColors(preset.colors) }).toEqual(preset.colors)
      expect(STORY_COLOR_PRESETS.filter((p) => isPresetActive(p, preset.colors))).toEqual([preset])
      expect(isPresetActive(preset, setStoryColor(preset.colors, 'band', '#123456'))).toBe(false)
    }
    expect(STORY_COLOR_PRESETS.some((p) => isPresetActive(p, undefined))).toBe(false)
  })

  it.each([{ name: 'Default', colors: DEFAULT_STORY_COLORS }, ...STORY_COLOR_PRESETS])('$name keeps text readable', ({ colors }) => {
    for (const bar of [colors.band, colors.bar, colors.barDark]) expect(contrast('#ffffff', bar)).toBeGreaterThan(4.1)
    for (const fill of [colors.panel, colors.paper]) {
      expect(contrast('#1d1a18', fill)).toBeGreaterThan(10)
      expect(contrast(colors.accent, fill)).toBeGreaterThan(4.4)
    }
  })
})

describe('own presets', () => {
  const colors = { ...DEFAULT_STORY_COLORS, band: '#112233' }

  it('replaces a preset with the same name in place', () => {
    const list = [{ name: 'Mine', colors }, { name: 'Other', colors }]
    const changed = { ...colors, bar: '#334455' }
    expect(withPreset(list, { name: ' mine', colors: changed }).map((p) => p.colors.bar)).toEqual(['#334455', DEFAULT_STORY_COLORS.bar])
    expect(withPreset(list, { name: 'New', colors }).map((p) => p.name)).toEqual(['Mine', 'Other', 'New'])
  })

  it('reads saved presets and drops broken ones', () => {
    expect(parsePresets(JSON.stringify([{ name: 'Mine', colors }]))).toEqual([{ name: 'Mine', colors }])
    expect(parsePresets(JSON.stringify([null, { colors }, { name: 'Half', colors: { band: '#112233', bar: 'red' } }]))).toEqual([{ name: 'Half', colors }])
    for (const raw of [null, '', '{', '{}', '5']) expect(parsePresets(raw)).toEqual([])
  })
})
