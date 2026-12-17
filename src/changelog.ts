export type ChangelogItem = { html: string; children: string[] }
export type ChangelogSection = { heading: string; items: ChangelogItem[] }
export type ChangelogRelease = { version: string; date: string; title: string; sections: ChangelogSection[] }

export type BumpKind = 'patch' | 'minor' | 'major'

const INTERNAL_SECTIONS = new Set(['decisions', 'learned', 'next', 'todo', 'known issues'])
const INTERNAL_SUBITEM = /^(learned|next):/i
const UNRELEASED_HEADING = '## [Unreleased]'

function escapeHtml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function stripDecisionRefs(text: string) {
  return text.replace(/\s*\(see \d{4}[^)]*\)/g, '')
}

export function renderInline(text: string) {
  const parts = stripDecisionRefs(text).split(/(`[^`]*`)/)
  return parts
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return `<code>${escapeHtml(part.slice(1, -1))}</code>`
      return escapeHtml(part)
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    })
    .join('')
}

export function parseChangelog(md: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = []
  let release: ChangelogRelease | null = null
  let section: ChangelogSection | null = null
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd()
    const releaseMatch = /^## \[([^\]]+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?(?:\s*-\s*(.+))?$/.exec(line)
    if (releaseMatch) {
      release = { version: releaseMatch[1], date: releaseMatch[2] ?? '', title: releaseMatch[3] ?? '', sections: [] }
      releases.push(release)
      section = null
      continue
    }
    if (!release) continue
    const sectionMatch = /^### (.+)$/.exec(line)
    if (sectionMatch) {
      const heading = sectionMatch[1].trim()
      if (INTERNAL_SECTIONS.has(heading.toLowerCase())) {
        section = null
        continue
      }
      section = release.sections.find((s) => s.heading === heading) ?? null
      if (!section) {
        section = { heading, items: [] }
        release.sections.push(section)
      }
      continue
    }
    if (!section) continue
    const top = /^- (.+)$/.exec(line)
    if (top) {
      section.items.push({ html: renderInline(top[1]), children: [] })
      continue
    }
    const sub = /^\s+- (.+)$/.exec(line)
    if (sub && section.items.length && !INTERNAL_SUBITEM.test(sub[1])) {
      section.items[section.items.length - 1].children.push(renderInline(sub[1]))
    }
  }
  for (const r of releases) r.sections = r.sections.filter((s) => s.items.length)
  return releases
}

export function parseVersion(version: string) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version.trim())
  if (!match) throw new Error(`Not a version: ${version}`)
  return [Number(match[1]), Number(match[2]), Number(match[3])] as const
}

export function compareVersions(a: string, b: string) {
  const pa = parseVersion(a)
  const pb = parseVersion(b)
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i]
  return 0
}

export function bumpVersion(version: string, kind: BumpKind) {
  const [major, minor, patch] = parseVersion(version)
  if (kind === 'major') return `${major + 1}.0.0`
  if (kind === 'minor') return `${major}.${minor + 1}.0`
  return `${major}.${minor}.${patch + 1}`
}

export function stampRelease(md: string, version: string, date: string) {
  if (!md.includes(UNRELEASED_HEADING)) throw new Error('CHANGELOG.md has no "## [Unreleased]" section')
  return md.replace(UNRELEASED_HEADING, `${UNRELEASED_HEADING}\n\n## [${version}] - ${date}`)
}

export function latestNotedVersion(releases: ChangelogRelease[]) {
  return releases.find((r) => r.version !== 'Unreleased' && r.sections.length)?.version ?? ''
}

export function isNewerThanSeen(version: string, lastSeen: string | null) {
  if (!lastSeen) return false
  try {
    return compareVersions(version, lastSeen) > 0
  } catch {
    return true
  }
}
