<script lang="ts">
  import type { Card } from '../types'
  import { app, currentTranslation } from '../state.svelte'
  import { inLanguage } from '../translation'
  import { renderToCanvas, type RenderResult } from '../render/renderToCanvas'
  import { numberedCards } from '../cards'
  import { isLandscape } from '../cardTypes'
  import { templateFor } from '../templates'
  import { cardJournal, journal } from '../storybook/state.svelte'
  import { missingCardKeywords, missingCardRefs, resolveCardRefs } from '../journalRefs'
  import { artPoint, type ArtWindow } from '../render/images'

  let { card }: { card: Card } = $props()

  let canvas: HTMLCanvasElement
  let showBleed = $state(false)
  let overflow = $state(false)
  let missing = $state<RenderResult['missing']>(null)
  let art: { window: ArtWindow; landscape: boolean; height: number } | null = null
  let drag: { pointer: number; x: number; y: number; imageX: number; imageY: number } | null = null
  let overArt = $state(false)
  let dragging = $state(false)
  const fullFrameWidth = 488
  const panelPadding = 24
  let panelWidth = $state(0)
  const frameWidth = $derived(panelWidth ? Math.min(fullFrameWidth, Math.floor(panelWidth - panelPadding)) : fullFrameWidth)
  const settingsView = $derived(app.project.settings)
  const landscapeView = $derived(isLandscape(card.type, templateFor(settingsView.template).edition))
  const trimW = $derived(landscapeView ? settingsView.cardHeightMm : settingsView.cardWidthMm)
  const trimH = $derived(landscapeView ? settingsView.cardWidthMm : settingsView.cardHeightMm)
  const cssPxPerMm = $derived(frameWidth / (trimW + settingsView.bleedMm * 2))
  const frameHeight = $derived((trimH + settingsView.bleedMm * 2) * cssPxPerMm)
  const linked = $derived(cardJournal())
  const missingRefs = $derived(missingCardRefs(card, linked?.numbers))
  const missingKeywords = $derived(missingCardKeywords(card, linked?.keywords))
  const linkMissing = $derived(!!app.project.settings.journalId && !journal.list.some((m) => m.id === app.project.settings.journalId))

  function translationOf(id: string) {
    const translation = currentTranslation()
    return translation && $state.snapshot({ ...translation, cards: { [id]: translation.cards[id] ?? {} } })
  }

  $effect(() => {
    const { cards: [shown], settings } = inLanguage([$state.snapshot(card)], $state.snapshot(app.project.settings), translationOf(card.id))
    const [numbered] = numberedCards([shown], app.project.cards, settings.showCardNumbers)
    const snap = resolveCardRefs(numbered, linked)
    const images = app.project.images
    const bleed = showBleed ? settings.bleedMm : 0
    const landscape = isLandscape(snap.type, templateFor(settings.template).edition)
    const scale = frameWidth / ((landscape ? settings.cardHeightMm : settings.cardWidthMm) + settings.bleedMm * 2)
    const pxPerMm = scale * (window.devicePixelRatio || 1)
    let cancelled = false
    const frame = requestAnimationFrame(async () => {
      const off = document.createElement('canvas')
      const res = await renderToCanvas(snap, settings, images, pxPerMm, bleed, off)
      if (cancelled) return
      canvas.width = landscape ? off.height : off.width
      canvas.height = landscape ? off.width : off.height
      canvas.style.width = `${((landscape ? settings.cardHeightMm : settings.cardWidthMm) + bleed * 2) * scale}px`
      const ctx = canvas.getContext('2d')!
      ctx.save()
      if (landscape) ctx.setTransform(0, 1, -1, 0, off.height, 0)
      ctx.drawImage(off, 0, 0)
      ctx.restore()
      if (showBleed) {
        ctx.strokeStyle = 'rgba(0,255,255,0.9)'
        ctx.setLineDash([6, 4])
        ctx.lineWidth = 1.5
        const b = bleed * pxPerMm
        ctx.strokeRect(b, b, canvas.width - b * 2, canvas.height - b * 2)
      }
      overflow = res.overflow
      missing = res.missing
      art = res.artWindow && { window: res.artWindow, landscape, height: off.height }
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  })

  function toCardPixels(e: { clientX: number; clientY: number }) {
    const box = canvas.getBoundingClientRect()
    const x = ((e.clientX - box.left) * canvas.width) / box.width
    const y = ((e.clientY - box.top) * canvas.height) / box.height
    const p = art!.landscape ? { x: y, y: art!.height - x } : { x, y }
    return artPoint(art!.window, p.x, p.y)
  }

  function onArt(e: { clientX: number; clientY: number }) {
    return !!art && !!card.image && toCardPixels(e).inside
  }

  const tenth = (v: number) => Math.round(v * 10) / 10

  function startDrag(e: PointerEvent) {
    if (e.pointerType === 'touch' || e.button > 2 || !onArt(e)) return
    e.preventDefault()
    const p = toCardPixels(e)
    drag = { pointer: e.pointerId, x: p.x, y: p.y, imageX: card.imageX || 0, imageY: card.imageY || 0 }
    dragging = true
    canvas.setPointerCapture(e.pointerId)
  }

  function moveDrag(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointer) {
      overArt = e.pointerType !== 'touch' && onArt(e)
      return
    }
    if (!art) return
    const p = toCardPixels(e)
    card.imageX = tenth(drag.imageX + ((p.x - drag.x) / art.window.w) * 100)
    card.imageY = tenth(drag.imageY + ((p.y - drag.y) / art.window.h) * 100)
  }

  function endDrag(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointer) return
    drag = null
    dragging = false
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
  }

  function blockMenu(e: MouseEvent) {
    if (dragging || onArt(e)) e.preventDefault()
  }

  function zoom(e: WheelEvent) {
    if (!e.ctrlKey || !onArt(e)) return
    e.preventDefault()
    const steps = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? e.deltaY / 100 : e.deltaY / 3
    const scale = card.imageScale > 0 ? card.imageScale : 100
    card.imageScale = Math.min(1000, Math.max(1, Math.round(scale * Math.pow(1.1, -steps))))
  }

  $effect(() => {
    canvas.addEventListener('wheel', zoom, { passive: false })
    return () => canvas.removeEventListener('wheel', zoom)
  })
</script>

<section class="app-panel" bind:clientWidth={panelWidth}>
  <h2>Preview</h2>
  <div class="opts">
    <label class="check"><input type="checkbox" bind:checked={showBleed} /> show bleed + trim line</label>
    <span class="dims">{settingsView.cardWidthMm} x {settingsView.cardHeightMm} mm{showBleed ? ` + ${settingsView.bleedMm} mm bleed` : ''}</span>
  </div>
  <div class="frame" style:width="{frameWidth}px" style:height="{frameHeight}px">
    <canvas
      bind:this={canvas}
      class:grab={overArt}
      class:dragging
      title={overArt ? 'Drag to move the art, Ctrl + wheel to scale it' : null}
      style:border-radius={showBleed ? null : `${3 * cssPxPerMm}px`}
      onpointerdown={startDrag}
      onpointermove={moveDrag}
      onpointerup={endDrag}
      onpointercancel={endDrag}
      onpointerleave={() => (overArt = false)}
      oncontextmenu={blockMenu}
      onauxclick={(e) => { if (e.button === 1) e.preventDefault() }}
    ></canvas>
  </div>
  {#if missing === 'type'}
    <div class="warn">No frame for this card type. Pick a type from the list.</div>
  {:else if missing === 'frames'}
    <div class="warn">Template frames not found. Run scripts/extract_pacg2e_frames.py on the template PDF.</div>
  {/if}
  {#if linkMissing}
    <div class="warn">The set's journal was deleted. Pick another one in Set settings.</div>
  {:else if missingRefs.length}
    <div class="warn">{app.project.settings.journalId ? 'No journal entry named' : 'No journal linked for'} {missingRefs.map((n) => `"${n}"`).join(', ')}{app.project.settings.journalId ? '' : '; pick one in Set settings'}.</div>
  {/if}
  {#if !linkMissing && missingKeywords.length}
    <div class="warn">{app.project.settings.journalId ? "Not in the journal's keywords:" : 'No journal linked for keywords'} {missingKeywords.map((n) => `"${n}"`).join(', ')}.</div>
  {/if}
  {#if overflow}
    <div class="warn">Some text doesn't fit even at minimum size (or there are more checks than the frame has slots).</div>
  {/if}
</section>

<style>
  .frame { display: flex; align-items: center; justify-content: center; }
  canvas { display: block; box-shadow: var(--shadow); }
  canvas.grab { cursor: grab; }
  canvas.dragging { cursor: grabbing; }
  .opts { display: flex; justify-content: space-between; margin-bottom: 8px; }
  .dims { color: var(--muted); font-size: 12px; }
</style>
