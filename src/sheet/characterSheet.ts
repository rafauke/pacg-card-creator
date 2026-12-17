import type { Card } from '../types'
import type { CharacterGroup } from '../characterLink'
import { ATTRIBUTES, CHARACTER_DECK_TYPES, deckCounts, parseHandSize, parseSkills } from '../character'
import { parseBlocks, parseInline, type Run } from '../render/richText'
import { cardColor } from '../cardTypes'

export const ROLES_PER_PAGE = 2

export interface SheetPage {
  group: CharacterGroup
  roles: Card[]
  first: boolean
}

export interface SheetOptions {
  widthMm: number
  heightMm: number
  art: string
  footer: string
  credit: string
}

const BOX = '<span class="cs-box"></span>'

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function runsHtml(runs: Run[]): string {
  return runs
    .map((r) => {
      const text = escapeHtml(r.text).replace(/☐/g, BOX)
      if (r.missing) return `<b class="cs-missing">${text}</b>`
      if (r.bold) return `<b>${text}</b>`
      if (r.italic) return `<i>${text}</i>`
      return text
    })
    .join('')
}

export function richHtml(text: string): string {
  return parseBlocks(text)
    .map((block) => {
      if (block.kind === 'gap') return ''
      if (block.kind === 'rule') return '<hr>'
      const html = runsHtml(block.runs)
      if (block.heading) return `<p class="cs-heading">${html}</p>`
      if (block.bullet) return `<p class="cs-hang">• ${html}</p>`
      if (html.startsWith(BOX)) return `<p class="cs-hang">${html}</p>`
      return `<p>${html}</p>`
    })
    .join('')
}

function inlineHtml(text: string): string {
  return runsHtml(parseInline(text.trim()))
}

function featBoxes(labels: string[]): string {
  return labels.map((l) => `<span class="cs-feat">${BOX}${escapeHtml(l)}</span>`).join('')
}

function handSizeHtml(raw: string): string {
  if (!raw.trim()) return ''
  const { count, feats } = parseHandSize(raw)
  const label = (f: string) => f.replace(/^\[ ?\]\s*/, '')
  return `<div class="cs-line"><span class="cs-label">Hand size</span><span class="cs-count">${escapeHtml(count)}</span>${featBoxes(feats.map(label))}</div>`
}

function proficienciesHtml(raw: string): string {
  const items = raw.split(',').map((p) => p.trim()).filter(Boolean)
  if (!items.length) return ''
  return `<div class="cs-label">Proficiencies</div><div class="cs-profs">${items.map((p) => `<span>${inlineHtml(p)}</span>`).join('')}</div>`
}

function powersHtml(raw: string): string {
  if (!raw.trim()) return ''
  return `<div class="cs-label">Powers</div><div class="cs-powers">${richHtml(raw)}</div>`
}

function skillsHtml(skills: Card | undefined): string {
  if (!skills?.skills.trim()) return ''
  const groups = parseSkills(skills.skills)
  const rows = ATTRIBUTES.map((attribute, i) => {
    const g = groups[i]
    const sub = g.skills.map((s) => `<div class="cs-skill">${escapeHtml(s)}</div>`).join('')
    return `<div class="cs-attr"><div class="cs-attr-row"><span class="cs-attr-name">${attribute}</span><span class="cs-die">${escapeHtml(g.die)}</span>${featBoxes(g.feats)}</div>${sub}</div>`
  }).join('')
  return `<div class="cs-table cs-skills"><div class="cs-thead">Skills</div>${rows}</div>`
}

function deckHtml(front: Card | undefined): string {
  if (!front) return ''
  const deck = front.characterDeck
  if (!CHARACTER_DECK_TYPES.some((t) => deck[t].trim()) && !front.favoredCard.trim()) return ''
  const rows = CHARACTER_DECK_TYPES.map((t) => {
    const [count = '', ...feats] = deckCounts(deck[t])
    return `<div class="cs-deck-row"><span class="cs-attr-name">${t}</span><span class="cs-count">${escapeHtml(count)}</span>${featBoxes(feats)}</div>`
  }).join('')
  const favored = front.favoredCard.trim() ? `<span>Favored card: ${escapeHtml(front.favoredCard.trim())}</span>` : ''
  return `<div class="cs-table cs-deck"><div class="cs-thead"><span>Deck list</span>${favored}</div>${rows}</div>`
}

function roleHtml(role: Card): string {
  const flavor = role.flavor.trim() ? `<div class="cs-role-text">${inlineHtml(role.flavor)}</div>` : ''
  return `<div class="cs-role"><h3>${escapeHtml(role.roleName.trim() || 'Role')}</h3>${flavor}${handSizeHtml(role.handSize)}${proficienciesHtml(role.proficiencies)}${powersHtml(role.powers)}</div>`
}

export function sheetPages(group: CharacterGroup): SheetPage[] {
  const pages: SheetPage[] = [{ group, roles: group.roles.slice(0, ROLES_PER_PAGE), first: true }]
  for (let i = ROLES_PER_PAGE; i < group.roles.length; i += ROLES_PER_PAGE) {
    pages.push({ group, roles: group.roles.slice(i, i + ROLES_PER_PAGE), first: false })
  }
  return pages
}

function headerHtml(group: CharacterGroup, small: boolean): string {
  const traits = group.kind === 'alt-role' ? ['Alt role'] : (group.skills?.traits ?? [])
  const traitHtml = traits.length ? `<div class="cs-traits">${traits.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}</div>` : ''
  return `<div class="cs-band${small ? ' cs-band-small' : ''}"><h1>${escapeHtml(group.name)}</h1>${traitHtml}</div>`
}

function characterHtml(group: CharacterGroup, art: string): string {
  const { front, skills } = group
  const cohort = front?.cohort.trim() ? `<div class="cs-line"><span class="cs-label">Cohort</span>${escapeHtml(front.cohort.trim())}</div>` : ''
  const about = front?.flavor.trim() ? front.flavor : (group.tokenBack?.flavor ?? '')
  const description = about.trim() ? `<div class="cs-description">${richHtml(about)}</div>` : ''
  const artHtml = art ? `<div class="cs-art"><img src="${escapeHtml(art)}" alt=""></div>` : ''
  return (
    `<div class="cs-top${art ? ' cs-has-art' : ''}">${headerHtml(group, false)}${artHtml}` +
    `<div class="cs-col">${skillsHtml(skills)}${handSizeHtml(skills?.handSize ?? '')}${proficienciesHtml(skills?.proficiencies ?? '')}${powersHtml(skills?.powers ?? '')}</div>` +
    `<div class="cs-col">${deckHtml(front)}${description}${cohort}</div></div>`
  )
}

function altRoleHtml(group: CharacterGroup, art: string): string {
  const text = group.altFront?.powers.trim() ? `<div class="cs-alt-front">${richHtml(group.altFront.powers)}</div>` : ''
  const artHtml = art ? `<div class="cs-art"><img src="${escapeHtml(art)}" alt=""></div>` : ''
  return `<div class="cs-top cs-alt${art ? ' cs-has-art' : ''}">${headerHtml(group, false)}${artHtml}<div class="cs-col">${text}</div></div>`
}

export function sheetMarkup(page: SheetPage, opts: SheetOptions): string {
  const color = cardColor(page.group.front ?? page.group.skills ?? page.group.cards[0])
  const alt = page.group.kind === 'alt-role'
  const top = page.first ? (alt ? altRoleHtml(page.group, opts.art) : characterHtml(page.group, opts.art)) : headerHtml(page.group, true)
  const roles = page.roles.length
    ? `<div class="cs-band cs-roles-band"><h2>${alt ? 'Alt roles' : 'Roles'}</h2></div><div class="cs-roles">${page.roles.map(roleHtml).join('')}</div>`
    : '<div class="cs-roles"></div>'
  const lines = [...new Set([opts.footer, opts.credit].map((l) => l.trim()).filter(Boolean))]
  const footer = lines.length ? `<div class="cs-footer">${lines.map((l) => `<div>${escapeHtml(l)}</div>`).join('')}</div>` : ''
  return `<div class="cs-page" style="width:${opts.widthMm}mm;height:${opts.heightMm}mm;--cs-color:${color}">${top}${roles}${footer}</div>`
}
