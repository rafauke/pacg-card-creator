import { describe, expect, it } from 'vitest'
import { readerViews, viewOfPage } from '../src/storybook/reader'

describe('reader views', () => {
  it('shows one page at a time', () => {
    expect(readerViews(3, false)).toEqual([[0], [1], [2]])
  })

  it('shows the cover alone, then pairs, like a book', () => {
    expect(readerViews(5, true)).toEqual([[0], [1, 2], [3, 4]])
    expect(readerViews(4, true)).toEqual([[0], [1, 2], [3]])
  })

  it('finds the view that holds a page', () => {
    const views = readerViews(5, true)
    expect(viewOfPage(views, 4)).toBe(2)
    expect(viewOfPage(views, 9)).toBe(0)
  })
})
