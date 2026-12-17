export interface ParsedCheck {
  connector: string
  skills: string[]
  difficulty: string
}

const CONNECTOR = /^(or|then|and)\b[:\s]*/i
const DIFFICULTY = /^(.*?)\s+(\d[\d\s+#a-z]*)$/i

export function parseCheckLine(line: string): ParsedCheck {
  let rest = line.trim()
  let connector = ''
  const c = CONNECTOR.exec(rest)
  if (c) {
    connector = c[1].toUpperCase()
    rest = rest.slice(c[0].length)
  }
  let difficulty = ''
  const d = DIFFICULTY.exec(rest)
  if (d) {
    rest = d[1]
    difficulty = d[2].trim()
  }
  const skills = rest.split(/\s+or\s+|,|\//i).map((s) => s.trim()).filter(Boolean)
  return { connector, skills, difficulty }
}

export function parseChecks(text: string): ParsedCheck[] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map(parseCheckLine)
}

export function splitDifficulty(difficulty: string): { base: string; modifier: string } {
  const m = /^(\d+)\s*(.*)$/.exec(difficulty.trim())
  if (!m) return { base: difficulty.trim(), modifier: '' }
  return { base: m[1], modifier: m[2].replace(/\s+/g, '') }
}
