import { getTypeDef, isArtOnPaper } from '../cardTypes'
import { customFrameImages, customTint, openFrameImages } from './openFrames'
import { PACG2E, cardBackUrl, frameIdFor } from './pacg2e'
import { renderPacg2eCard } from './pacg2eRender'
import { drawTracker } from './trackerCard'
import type { CardDrawing, CardTemplate, DrawResult } from './template'

function trackerStyle(color: string) {
  const [pale, dark] = customTint(color)
  return { family: 'Oswald', weight: 300, boldWeight: 500, border: '#000000', main: color, dark, pale, paper: '#efe6c6' }
}

async function draw(drawing: CardDrawing): Promise<DrawResult> {
  const { ctx, card, settings, ...options } = drawing
  const type = getTypeDef(card.type)
  if (type.custom === 'tracker') return drawTracker(drawing, trackerStyle(type.color))
  const custom = customFrameImages(type)
  const id = custom ? null : frameIdFor(card)
  const def = custom?.def ?? (id ? PACG2E.frames[id] : null)
  const images = custom ? await custom.images : id && def ? await openFrameImages(id, def) : null
  if (!images || !def) return { overflow: false, missing: 'type' }
  const cut = options.art && def.art ? images.cut() : null
  const onPaper = isArtOnPaper(card)
  const layers = custom && !card.check.trim() ? { ...images.layers, order: images.layers.order.filter((layer) => layer !== 'checks'), checks: undefined } : images.layers
  const frame = cut && !onPaper ? cut : images.frame()
  const { overflow } = renderPacg2eCard(ctx, card, settings, { ...options, frame, cut, layers, paper: onPaper ? images.paper : null, def })
  return { overflow, missing: null }
}

export const openTemplate: CardTemplate = { id: 'open2e', name: 'Open 2e (CC0)', edition: '2e', note: 'The same layout drawn in code with CC0 textures. You can add your own card types.', ownTypes: true, cardBackUrl: cardBackUrl(), draw }
