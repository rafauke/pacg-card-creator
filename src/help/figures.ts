import { PACG2E } from '../templates/pacg2e'

const html = String.raw

export const SHOT_DIR = '/help/img/'

export function shot(name: string, alt: string, caption: string): string {
  return html`<figure class="shot"><img src="${SHOT_DIR}${name}.png" alt="${alt}"><figcaption>${caption}</figcaption></figure>`
}

interface Callout {
  side: 'left' | 'right'
  at: [number, number]
  part: string
  fields: string
}

const weapon = PACG2E.frames['weapon-2']
const [, titleTop, , titleBottom] = weapon.name
const titleMiddle = (titleTop + titleBottom) / 2
const firstCheck = weapon.checks![0].difficulty!
const art = weapon.art!
const traits = weapon.traits!
const powers = weapon.powers!
const powersBox = weapon.powersBox!
const [cornerX, cornerY, cornerRadius] = weapon.corner
const EDGE_REACH_MM = 1.6

const WEAPON_CALLOUTS: Callout[] = [
  { side: 'left', at: [EDGE_REACH_MM, titleMiddle], part: 'Name', fields: 'The <strong>Name</strong> field.' },
  { side: 'right', at: [PACG2E.widthMm - EDGE_REACH_MM, titleMiddle], part: 'Type and level', fields: '<strong>Type</strong> picks the frame and color, <strong>Level</strong> is the number after it.' },
  { side: 'left', at: [EDGE_REACH_MM, (PACG2E.standard.checkBox[1] + firstCheck[1]) / 2], part: 'Check', fields: '<strong>Check label</strong> and <strong>Check</strong>. A second line adds another check.' },
  { side: 'right', at: [(art[0] + art[2]) / 2, (art[1] + art[3]) / 2], part: 'Art', fields: '<strong>Art</strong>, placed with Scale, Move, Rotate and Mirror, or by dragging it on the preview.' },
  { side: 'left', at: [powersBox[0] + 0.6, (powers[1] + powers[3]) / 2], part: 'Powers', fields: '<strong>Powers</strong>, with <strong>Flavor text</strong> under them. The box grows with the text.' },
  { side: 'right', at: [traits[2] - 2, (traits[1] + traits[3]) / 2], part: 'Traits', fields: '<strong>Traits</strong>. <strong>Special traits</strong> sit above them as colored bars.' },
  { side: 'right', at: [cornerX + cornerRadius * 0.8, cornerY - cornerRadius * 0.6], part: 'Set mark', fields: 'The set\'s name or icon, from <strong>Set settings</strong> or <strong>Set</strong> and <strong>Set icon</strong> on this card.' },
  { side: 'left', at: [EDGE_REACH_MM, (weapon.license ?? PACG2E.heightMm - 2) + 0.6], part: 'Bottom line', fields: 'The set\'s line, or <strong>Line at the bottom</strong> on this card.' },
]

function percent(value: number, of: number): string {
  return `${Math.round((value / of) * 1000) / 10}%`
}

function calloutHtml(c: Callout, number: number): string {
  const x = percent(c.at[0], PACG2E.widthMm)
  const top = percent(c.at[1], PACG2E.heightMm)
  const line = c.side === 'left' ? `left:0;width:${x}` : `left:${x};right:0`
  return html`<span class="leader ${c.side}" style="top:${top};${line}"></span><span class="callout ${c.side}" aria-hidden="true" style="top:${top}">${number}</span>`
}

export function cardAnatomy(): string {
  const callouts = WEAPON_CALLOUTS.map((c, i) => calloutHtml(c, i + 1)).join('')
  const legend = WEAPON_CALLOUTS.map((c) => html`<li><strong>${c.part}</strong>: ${c.fields}</li>`).join('')
  return html`<figure class="anatomy"><div class="anatomy-card"><div class="anatomy-frame"><img src="${SHOT_DIR}anatomy-weapon-2e.png" alt="A second edition weapon card with its parts numbered">${callouts}</div></div><ol>${legend}</ol><figcaption>The parts of a second edition card and the fields that fill them.</figcaption></figure>`
}
