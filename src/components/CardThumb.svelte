<script lang="ts">
  import type { Card, Project } from '../types'
  import { renderToCanvas } from '../render/renderToCanvas'
  import { numberedCards } from '../cards'
  import { isLandscape } from '../cardTypes'
  import { templateFor } from '../templates'
  import { resolveCardRefs } from '../journalRefs'
  import { journalInfo } from '../storybook/state.svelte'

  let { card, project, width = 240 }: { card: Card; project: Project; width?: number } = $props()

  let canvas: HTMLCanvasElement

  $effect(() => {
    const settings = $state.snapshot(project.settings)
    const [numbered] = numberedCards([$state.snapshot(card)], project.cards, settings.showCardNumbers)
    const snap = resolveCardRefs(numbered, journalInfo(settings.journalId || undefined))
    const images = project.images
    const landscape = isLandscape(snap.type, templateFor(settings.template).edition)
    const pxPerMm = (width / (landscape ? settings.cardHeightMm : settings.cardWidthMm)) * (window.devicePixelRatio || 1)
    let cancelled = false
    const off = document.createElement('canvas')
    renderToCanvas(snap, settings, images, pxPerMm, 0, off).then(() => {
      if (cancelled || !canvas) return
      canvas.width = landscape ? off.height : off.width
      canvas.height = landscape ? off.width : off.height
      canvas.style.width = `${width}px`
      const ctx = canvas.getContext('2d')!
      ctx.save()
      if (landscape) ctx.setTransform(0, 1, -1, 0, off.height, 0)
      ctx.drawImage(off, 0, 0)
      ctx.restore()
    })
    return () => {
      cancelled = true
    }
  })
</script>

<canvas bind:this={canvas}></canvas>

<style>
  canvas { display: block; border-radius: 8px; box-shadow: 0 6px 24px rgb(0 0 0 / 0.5); }
</style>
