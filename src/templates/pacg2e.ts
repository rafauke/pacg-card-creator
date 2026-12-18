import spec from './pacg2e.json'
import type { Card } from '../types'
import { normalizeTypeId, storyBaneKind, type CardTypeDef, type CustomLayout } from '../cardTypes'
import { parseChecks } from '../render/checks'
import type { FrameImage } from '../render/images'

export type Rect = [number, number, number, number]

export interface FrameCheck {
  skill: Rect
  difficulty?: Rect
}

export interface DeckTableDef {
  label: [number, number]
  columns: [number, number][]
  header: [number, number]
  rows: [number, number][]
  capMm: number
  baselineInsetMm: number
  ink: string
}

export interface CharacterDeckDef {
  label: [number, number]
  header: [number, number]
  rows: [number, number][]
}

export interface SkillsTableDef {
  box: Rect
  header: [number, number]
  rows: [number, number][]
}

export interface RoleDef {
  bar: Rect
  nameBaseline: number
  text: Rect
  header?: { box: Rect; text: Rect }
}

export interface WildcardRowDef {
  x: [number, number]
  circleX: number
  side: 'left' | 'right'
}

export interface WildcardDef {
  rows: WildcardRowDef[]
  paintOrder: number[]
  circleRadius: number
  boxRadius: number
  lineWidth: number
  fill: string
  ink: string
  circleFill: string
  stack: [number, number]
  gap: number
  minBoxHeight: number
  circleBelowTop: number
  circleMinCenter: number
  circleMinGap: number
  textTop: number
  textBottom: number
  textSide: number
  textCircleGap: { left: number; right: number }
  hug: number
}

export interface RosterDef {
  panel: { top: number; bottom: number; fill: string; ring: string; ringWidth: number; aboveTable: number }
  table: {
    left: number
    numberWidth: number
    columnWidth: number
    headerTop: number
    headerHeight: number
    rowHeight: number
    bottom: number
    minTop: number
    lineWidth: number
    line: string
    fill: string
    cell: string
  }
  title: { capMm: number; baseline: number }
  footer: { capTop: number; lastBaseline: number }
}

export interface FrameDef {
  page: number
  art?: Rect
  name: Rect
  powers?: Rect
  powersBox?: Rect
  corner: [number, number, number]
  traits?: Rect
  checks?: FrameCheck[]
  connector?: Rect
  hour?: Rect
  hourLabel?: [number, number]
  subtype?: Rect
  flavor?: { rect: Rect; box: Rect; color: string; italic: boolean }
  typeBar?: { rect: Rect; colors: Record<string, string> }
  deckTable?: DeckTableDef
  characterDeck?: CharacterDeckDef
  skills?: SkillsTableDef
  role?: RoleDef
  wildcard?: WildcardDef
  roster?: RosterDef
  landscape?: boolean
  images?: string
  layerImages?: Record<string, string>
  sections?: boolean
  typeLabel: string
  powersLabel?: string
  license: number
  standard?: boolean
  barrierFrame?: string
  compose?: unknown
  opBoxes?: Record<string, [number, number][]>
  opAbove?: Record<string, [number, number][]>
}

export type BoxLayer = 'powers' | 'checks' | 'traits' | 'hour' | 'table' | 'flavor' | 'skills' | 'wildcard' | 'roster' | 'edges'

export interface FrameLayerManifest {
  order: BoxLayer[]
  above: BoxLayer[]
}

export interface FrameLayers {
  order: BoxLayer[]
  powers?: FrameImage
  checks?: FrameImage
  traits?: FrameImage
  table?: FrameImage
  flavor?: FrameImage
  hour?: FrameImage
  skills?: FrameImage
  wildcard?: FrameImage
  roster?: FrameImage
  edges?: FrameImage
  above: Partial<Record<BoxLayer, FrameImage>>
}

export interface StandardGeometry {
  checks: FrameCheck[]
  connector: Rect
  checkBox: Rect
  powersBox: Rect
  traitsBox: Rect
}

export interface TemplateSpec {
  id: string
  widthMm: number
  heightMm: number
  standard: StandardGeometry
  frames: Record<string, FrameDef>
  types: Record<string, [string, string]>
}

export const PACG2E = spec as unknown as TemplateSpec

export const CUSTOM_FRAME_BASES: Record<Exclude<CustomLayout, 'tracker'>, string> = { boon: 'item-2', bane: 'monster-2', support: 'cohort' }

export function customFrameDef(type: CardTypeDef): FrameDef | null {
  if (!type.custom || type.custom === 'tracker') return null
  return { ...PACG2E.frames[CUSTOM_FRAME_BASES[type.custom]], typeLabel: type.label }
}

export function frameIdFor(card: Card): string | null {
  const pair = PACG2E.types[normalizeTypeId(card.type)]
  if (!pair) return null
  const id = parseChecks(card.check).length >= 2 ? pair[1] : pair[0]
  const barrierFrame = PACG2E.frames[id]?.barrierFrame
  return barrierFrame && storyBaneKind(card.subtype).toLowerCase() === 'barrier' ? barrierFrame : id
}

export function frameUrl(id: string, cut: boolean): string {
  return `${import.meta.env.BASE_URL}templates/pacg2e/${id}${cut ? '-cut' : ''}.webp`
}

export function cardBackUrl(): string {
  return `${import.meta.env.BASE_URL}templates/pacg2e/card-back.webp`
}

export function paperUrl(): string {
  return `${import.meta.env.BASE_URL}templates/pacg2e/paper.jpg`
}

export function frameLayerUrl(id: string, layer: string): string {
  return `${import.meta.env.BASE_URL}templates/pacg2e/${id}-${layer}.webp`
}

export function frameManifestUrl(id: string): string {
  return `${import.meta.env.BASE_URL}templates/pacg2e/${id}.json`
}
