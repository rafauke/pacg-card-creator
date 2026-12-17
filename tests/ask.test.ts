import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { answer, ask, askConfirm, askText } from '../src/ask.svelte'

const confirmQuestion = { title: 'Delete?', confirmLabel: 'Delete' }
const textQuestion = { title: 'Rename', label: 'Name', value: 'Old', confirmLabel: 'Rename' }

describe('in-app questions', () => {
  it('confirms only when answered, not when cancelled', async () => {
    const yes = askConfirm(confirmQuestion)
    answer('')
    expect(await yes).toBe(true)
    const no = askConfirm(confirmQuestion)
    answer(null)
    expect(await no).toBe(false)
    expect(ask.current).toBe(null)
  })

  it('returns trimmed text, and null for blank or cancelled', async () => {
    const named = askText(textQuestion)
    answer('  New name ')
    expect(await named).toBe('New name')
    const blank = askText(textQuestion)
    answer('   ')
    expect(await blank).toBe(null)
  })

  it('cancels an open question when another one is asked', async () => {
    const first = askConfirm(confirmQuestion)
    const second = askText(textQuestion)
    expect(await first).toBe(false)
    answer('B')
    expect(await second).toBe('B')
  })

  it('uses no native browser dialogs anywhere in src', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|svelte)$/.test(f))
    const offenders = files.filter((f) => /(?<![\w.])(window\.)?(confirm|prompt|alert)\(/.test(readFileSync(`src/${f}`, 'utf8')))
    expect(offenders).toEqual([])
  })
})
