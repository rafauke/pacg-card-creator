import { bookletSpreads } from './booklet'

export function readerViews(pageCount: number, spreads: boolean): number[][] {
  if (!spreads) return Array.from({ length: pageCount }, (_, i) => [i])
  return bookletSpreads(pageCount)
    .map((spread) => spread.flatMap((cell) => (cell.kind === 'page' ? [cell.index] : [])))
    .filter((view) => view.length)
}

export function viewOfPage(views: number[][], page: number): number {
  const at = views.findIndex((view) => view.includes(page))
  return at < 0 ? 0 : at
}
