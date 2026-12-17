export type SpreadCell = { kind: 'page'; index: number } | { kind: 'none' }

export function bookletSpreads(pages: number): [SpreadCell, SpreadCell][] {
  const cells: SpreadCell[] = [{ kind: 'none' }, ...Array.from({ length: pages }, (_, index) => ({ kind: 'page' as const, index })), { kind: 'none' }]
  const spreads: [SpreadCell, SpreadCell][] = []
  for (let i = 0; i + 1 < cells.length; i += 2) spreads.push([cells[i], cells[i + 1]])
  return spreads
}
