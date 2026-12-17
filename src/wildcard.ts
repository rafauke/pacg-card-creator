export interface WildcardEntry {
  title: string
  text: string
}

export const WILDCARD_SLOTS = 6

export function emptyWildcard(): WildcardEntry[] {
  return Array.from({ length: WILDCARD_SLOTS }, () => ({ title: '', text: '' }))
}

function fill(entries: WildcardEntry[]): WildcardEntry[] {
  return emptyWildcard().map((blank, i) => entries[i] ?? blank)
}

export function parseWildcard(raw: unknown): WildcardEntry[] {
  if (Array.isArray(raw)) {
    return fill(
      raw.slice(0, WILDCARD_SLOTS).map((e) => {
        const o = e && typeof e === 'object' ? (e as Record<string, unknown>) : {}
        return { title: String(o.title ?? '').trim(), text: String(o.text ?? '').trim() }
      }),
    )
  }
  const entries: WildcardEntry[] = []
  let current: WildcardEntry | null = null
  for (const line of String(raw ?? '').replace(/\\n/g, '\n').split('\n')) {
    const heading = line.trim().match(/^#\s*(.*)$/)
    if (heading) {
      current = { title: heading[1].trim(), text: '' }
      entries.push(current)
      continue
    }
    if (!current) {
      if (!line.trim()) continue
      current = { title: '', text: '' }
      entries.push(current)
    }
    current.text = current.text ? `${current.text}\n${line}` : line
  }
  return fill(entries.slice(0, WILDCARD_SLOTS).map((e) => ({ title: e.title, text: e.text.trim() })))
}

export function wildcardUsed(entries: WildcardEntry[]): WildcardEntry[] {
  let count = entries.length
  while (count && !entries[count - 1].title.trim() && !entries[count - 1].text.trim()) count--
  return entries.slice(0, count)
}

export function formatWildcard(entries: WildcardEntry[]): string {
  return wildcardUsed(entries)
    .map((e) => `# ${e.title.trim()}\n${e.text.trim()}`.trim())
    .join('\n')
}
