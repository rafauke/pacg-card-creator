import { isArtOnPaper } from '../cardTypes'
import { loadImage } from '../render/images'
import { PACG2E, cardBackUrl, frameIdFor, frameLayerUrl, frameManifestUrl, frameUrl, paperUrl, type FrameLayerManifest, type FrameLayers } from './pacg2e'
import { renderPacg2eCard } from './pacg2eRender'
import type { CardDrawing, CardTemplate, DrawResult } from './template'

const manifests = new Map<string, Promise<FrameLayerManifest | null>>()

function loadManifest(id: string): Promise<FrameLayerManifest | null> {
  let manifest = manifests.get(id)
  if (!manifest) {
    manifest = fetch(frameManifestUrl(id))
      .then((res) => (res.ok ? (res.json() as Promise<FrameLayerManifest>) : null))
      .catch(() => null)
    manifests.set(id, manifest)
  }
  return manifest
}

async function loadLayers(id: string, layerImages: Record<string, string> = {}): Promise<FrameLayers | null> {
  const manifest = await loadManifest(id)
  if (!manifest) return null
  const borrowed = Object.keys(layerImages) as FrameLayers['order']
  const order = [...borrowed, ...manifest.order.filter((layer) => !borrowed.includes(layer))]
  const [boxes, above] = await Promise.all([
    Promise.all(order.map((layer) => loadImage(frameLayerUrl(layerImages[layer] ?? id, layer)))),
    Promise.all(manifest.above.map((layer) => loadImage(frameLayerUrl(id, `above-${layer}`)))),
  ])
  if ([...boxes, ...above].some((img) => !img)) return null
  const layers: FrameLayers = { order, above: {} }
  order.forEach((layer, i) => (layers[layer] = boxes[i]!))
  manifest.above.forEach((layer, i) => (layers.above[layer] = above[i]!))
  return layers
}

async function draw({ ctx, card, settings, pxPerMm, bleedMm, art, setIcon }: CardDrawing): Promise<DrawResult> {
  const id = frameIdFor(card)
  if (!id) return { overflow: false, missing: 'type' }
  const def = PACG2E.frames[id]
  const frameImages = def.images ?? id
  const [frame, cut, layers, paper] = await Promise.all([
    loadImage(frameUrl(frameImages, false)),
    art ? loadImage(frameUrl(frameImages, true)) : null,
    loadLayers(frameImages, def.layerImages),
    art && isArtOnPaper(card) ? loadImage(paperUrl()) : null,
  ])
  if (!frame || !layers) return { overflow: false, missing: 'frames' }
  const { overflow } = renderPacg2eCard(ctx, card, settings, { pxPerMm, bleedMm, art, setIcon, frame, cut, paper, layers, def })
  return { overflow, missing: null }
}

export const pacg2eTemplate: CardTemplate = { id: PACG2E.id, name: 'PACG 2e', edition: '2e', note: 'The Pathfinder 2e blank frames, like Core Set and Curse of the Crimson Throne. Only the standard card types.', ownTypes: false, cardBackUrl: cardBackUrl(), draw }
