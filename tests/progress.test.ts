import { expect, test } from 'vitest'
import { progressText } from '../src/export/progress'

test('shows the count once the total is known', () => {
  expect(progressText('Grid PDF', 0, 0)).toBe('Grid PDF...')
  expect(progressText('Grid PDF', 12, 48)).toBe('Grid PDF: 12 of 48')
})
