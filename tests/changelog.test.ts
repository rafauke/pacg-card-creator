import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { bumpVersion, compareVersions, isNewerThanSeen, latestNotedVersion, parseChangelog, renderInline, stampRelease } from '../src/changelog'

const md = `# Changelog

Intro text.

## [Unreleased]

### Added
- New thing (see 0075).
  - Learned: internal note.
  - Detail users care about.

## [0.2.0] - 2026-12-13 - 2e template look

Commit \`c8ceace\`.

### Added
- Cards render on **templates** with \`code\` <b>.
  - Next: internal.

### Decisions
0010, 0011.

### Learned
- Something internal.

### Known issues
- Internal.

### Added
- Second added list.
`

describe('parseChangelog', () => {
  const releases = parseChangelog(md)

  it('reads releases with version, date and title', () => {
    expect(releases.map((r) => [r.version, r.date, r.title])).toEqual([
      ['Unreleased', '', ''],
      ['0.2.0', '2026-12-13', '2e template look'],
    ])
  })

  it('drops internal sections, Learned/Next sub-bullets and decision refs', () => {
    expect(releases[0].sections).toEqual([{ heading: 'Added', items: [{ html: 'New thing.', children: ['Detail users care about.'] }] }])
    expect(releases[1].sections.map((s) => s.heading)).toEqual(['Added'])
    expect(releases[1].sections[0].items.map((i) => i.html)).toContain('Second added list.')
    expect(releases[1].sections[0].items[0].children).toEqual([])
  })

  it('escapes html and renders code, bold and links', () => {
    expect(releases[1].sections[0].items[0].html).toBe('Cards render on <strong>templates</strong> with <code>code</code> &lt;b&gt;.')
    expect(renderInline('see [docs](https://x.y/z) and [local](docs/a.md)')).toBe('see <a href="https://x.y/z" target="_blank" rel="noopener">docs</a> and local')
  })

  it('parses the real CHANGELOG.md without internal notes', () => {
    const real = parseChangelog(readFileSync('CHANGELOG.md', 'utf8'))
    expect(real[0].version).toBe('Unreleased')
    const html = JSON.stringify(real)
    expect(html).not.toMatch(/Learned:|\(see \d{4}/)
    expect(real.flatMap((r) => r.sections.map((s) => s.heading)).every((h) => !['Todo', 'Learned', 'Decisions', 'Next', 'Known issues'].includes(h))).toBe(true)
  })
})

describe('releases', () => {
  it('bumps semver', () => {
    expect(bumpVersion('0.2.0', 'patch')).toBe('0.2.1')
    expect(bumpVersion('0.2.3', 'minor')).toBe('0.3.0')
    expect(bumpVersion('0.2.3', 'major')).toBe('1.0.0')
  })

  it('compares versions numerically', () => {
    expect(compareVersions('0.10.0', '0.9.9')).toBeGreaterThan(0)
    expect(compareVersions('v1.0.0', '1.0.0')).toBe(0)
    expect(isNewerThanSeen('0.3.0', '0.2.0')).toBe(true)
    expect(isNewerThanSeen('0.3.0', '0.3.0')).toBe(false)
    expect(isNewerThanSeen('0.3.0', null)).toBe(false)
  })

  it('stamps Unreleased as a release and opens a new empty Unreleased', () => {
    const stamped = stampRelease(md, '0.3.0', '2026-12-20')
    expect(stamped).toContain('## [Unreleased]\n\n## [0.3.0] - 2026-12-20\n\n### Added\n- New thing')
    expect(parseChangelog(stamped).map((r) => r.version)).toEqual(['Unreleased', '0.3.0', '0.2.0'])
    expect(latestNotedVersion(parseChangelog(stamped))).toBe('0.3.0')
    expect(latestNotedVersion(parseChangelog(stampRelease(stamped, '0.3.1', '2026-12-21')))).toBe('0.3.0')
    expect(latestNotedVersion(parseChangelog('# Changelog\n\n## [Unreleased]\n'))).toBe('')
  })
})
