import type { Edition } from '../cardTypes'
import type { Card, Settings } from '../types'

export interface CardDrawing {
  ctx: CanvasRenderingContext2D
  card: Card
  settings: Settings
  pxPerMm: number
  bleedMm: number
  art: HTMLImageElement | null
  setIcon: HTMLImageElement | null
  setLogo?: HTMLImageElement | null
}

export type MissingPart = 'type' | 'frames'

export interface DrawResult {
  overflow: boolean
  missing: MissingPart | null
}

export interface CardTemplate {
  id: string
  name: string
  edition: Edition
  cardBackUrl: string
  note: string
  ownTypes: boolean
  draw(drawing: CardDrawing): Promise<DrawResult>
}
