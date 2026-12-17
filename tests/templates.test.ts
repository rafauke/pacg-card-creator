import { describe, expect, it } from 'vitest'
import { TEMPLATES, templateFor } from '../src/templates'
import { emptyProject, normalizeStoredProject, parseProjectJson, projectToJson } from '../src/io/project'
import { DEFAULT_SETTINGS } from '../src/types'

describe('card template', () => {
  it('has a template behind the default and unique ids', () => {
    expect(TEMPLATES.map((t) => t.id)).toContain(DEFAULT_SETTINGS.template)
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length)
  })

  it('falls back to the default for an unknown id', () => {
    expect(templateFor('gone').id).toBe(DEFAULT_SETTINGS.template)
  })

  it('opens sets saved before the setting on the default', () => {
    expect(normalizeStoredProject({ cards: [], settings: { dpi: 300 } }, 'x')!.settings.template).toBe('pacg2e')
  })

  it('survives saving and opening a set file', () => {
    const project = emptyProject('Goblin Week', { ...DEFAULT_SETTINGS, template: 'open2e' })
    expect(parseProjectJson(projectToJson(project, true)).settings?.template).toBe('open2e')
  })
})
