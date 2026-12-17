import { isArtOnPaper } from '../cardTypes'
import { openFrameImages } from './openFrames'
import { PACG2E, cardBackUrl, frameIdFor } from './pacg2e'
import { renderPacg2eCard } from './pacg2eRender'
import type { CardDrawing, CardTemplate, DrawResult } from './template'

async function draw({ ctx, card, settings, ...options }: CardDrawing): Promise<DrawResult> {
  const id = frameIdFor(card)
  const def = id ? PACG2E.frames[id] : null
  const images = id && def && openFrameImages(id, def)
  if (!images) return { overflow: false, missing: 'type' }
  const cut = options.art && def.art ? images.cut() : null
  const frame = cut && !isArtOnPaper(card) ? cut : images.frame()
  const { overflow } = renderPacg2eCard(ctx, card, settings, { ...options, frame, cut, layers: images.layers, paper: null, def })
  return { overflow, missing: null }
}

export const openTemplate: CardTemplate = { id: 'open2e', name: 'Open 2e (simple shapes)', edition: '2e', cardBackUrl: cardBackUrl(), draw }
