import { expect, it, vi } from 'vitest'
import { emptyProject, stampVersion } from '../src/io/project'
import { app, currentTranslation } from '../src/state.svelte'

vi.mock('../src/translation', async (original) => ({ ...(await original<typeof import('../src/translation')>()), LANGUAGES_ENABLED: false }))

it('turned off, shows English and still keeps the translations when saving', () => {
  const translations = { Deutsch: { words: { fire: 'Feuer' }, frame: {}, cards: {} } }
  app.project = { ...emptyProject('Ember'), translations }
  app.language = 'Deutsch'
  expect(currentTranslation()).toBeUndefined()
  expect(stampVersion(app.project)).toMatchObject({ version: 2, translations })
})
