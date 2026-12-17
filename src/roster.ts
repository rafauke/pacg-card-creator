export const ROSTER_SIZE = 6

export interface Roster {
  columns: string[]
  cells: string[][]
}

export function emptyRoster(): Roster {
  return {
    columns: Array.from({ length: ROSTER_SIZE }, () => ''),
    cells: Array.from({ length: ROSTER_SIZE }, () => Array.from({ length: ROSTER_SIZE }, () => '')),
  }
}

function sixOf(values: unknown[]): string[] {
  return Array.from({ length: ROSTER_SIZE }, (_, i) => String(values[i] ?? '').trim())
}

export function parseRoster(raw: unknown): Roster {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const o = raw as Record<string, unknown>
    const columns = Array.isArray(o.columns) ? o.columns : []
    const cells = Array.isArray(o.cells) ? o.cells : []
    return { columns: sixOf(columns), cells: Array.from({ length: ROSTER_SIZE }, (_, r) => sixOf(Array.isArray(cells[r]) ? cells[r] : [])) }
  }
  const lines = String(raw ?? '')
    .replace(/\\n/g, '\n')
    .split('\n')
    .filter((line) => line.trim())
  const split = (line: string | undefined) => sixOf((line ?? '').split('|'))
  return { columns: split(lines[0]), cells: Array.from({ length: ROSTER_SIZE }, (_, r) => split(lines[r + 1])) }
}

export function formatRoster(roster: Roster): string {
  const rows = [roster.columns, ...roster.cells]
  if (rows.every((row) => row.every((v) => !v.trim()))) return ''
  return rows.map((row) => row.map((v) => v.trim()).join(' | ')).join('\n')
}
