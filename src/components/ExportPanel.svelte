<script lang="ts">
  import { addLibraryImages, app, selectedCard, setEdition } from '../state.svelte'
  import { CARD_SIZES, DEFAULT_SETTINGS, PAPER_MM, type PaperSize } from '../types'
  import { COMMUNITY_USE_LINE, cardBottomLine } from '../bottomLine'
  import { gridLayout } from '../export/grid'
  import { exportJob, runExport } from '../export/job.svelte'
  import { downloadBlob, slug } from '../io/download'
  import { numberedCards } from '../cards'
  import { cardJournal, journal } from '../storybook/state.svelte'
  import { resolveCardsRefs } from '../journalRefs'
  import { untrack } from 'svelte'
  import { snapshotCards } from '../projectSnapshot.svelte'
  import { checkSummary, checkTranslation, setWords } from '../translationCheck'
  import TranslationCheckDialog from './TranslationCheckDialog.svelte'
  import { inLanguage, languageSlug, LANGUAGES_ENABLED, ORIGINAL_LANGUAGE } from '../translation'
  import { KIND_NOUN, sheetGroups } from '../characterLink'
  import { backPairs } from '../cardBack'
  import { templateFor, templatesOf } from '../templates'
  import { printHint, sheetItems, singleCardItems } from '../export/duplex'

  const s = $derived(app.project.settings)
  const grid = $derived(gridLayout(app.project.settings))
  const sizeKey = $derived(
    CARD_SIZES.find((c) => c.w === s.cardWidthMm && c.h === s.cardHeightMm)?.label ?? 'custom',
  )
  const sizeIsDefault = $derived(
    s.cardWidthMm === DEFAULT_SETTINGS.cardWidthMm &&
      s.cardHeightMm === DEFAULT_SETTINGS.cardHeightMm &&
      s.bleedMm === DEFAULT_SETTINGS.bleedMm &&
      s.dpi === DEFAULT_SETTINGS.dpi,
  )
  let overrideSize = $state(false)
  const showSize = $derived(overrideSize || !sizeIsDefault)
  const busy = $derived(!!exportJob.text)

  async function uploadSetImage(files: FileList | null, field: 'setIcon' | 'setLogo' | 'backImage') {
    const f = files?.[0]
    if (!f) return
    const [name] = await addLibraryImages([f])
    app.project.settings[field] = name
  }

  function pickSize(label: string) {
    const size = CARD_SIZES.find((c) => c.label === label)
    if (size) {
      app.project.settings.cardWidthMm = size.w
      app.project.settings.cardHeightMm = size.h
    }
  }

  function resetSize() {
    app.project.settings.cardWidthMm = DEFAULT_SETTINGS.cardWidthMm
    app.project.settings.cardHeightMm = DEFAULT_SETTINGS.cardHeightMm
    app.project.settings.bleedMm = DEFAULT_SETTINGS.bleedMm
    app.project.settings.dpi = DEFAULT_SETTINGS.dpi
    overrideSize = false
  }

  const languages = $derived(LANGUAGES_ENABLED ? Object.keys(app.project.translations) : [])
  let printLanguage = $derived(app.setId && languages.includes(app.language) ? app.language : ORIGINAL_LANGUAGE)
  let checkDialog: TranslationCheckDialog
  const printCheck = $derived.by(() => {
    const language = printLanguage
    if (language === ORIGINAL_LANGUAGE || !app.sets) return null
    return untrack(() => {
      const cards = snapshotCards(app.project)
      return checkTranslation(cards, setWords(cards, setEdition()), $state.snapshot(app.project.translations[language]))
    })
  })
  const printTranslation = () => (printLanguage === ORIGINAL_LANGUAGE ? undefined : $state.snapshot(app.project.translations[printLanguage]))

  const setSlug = () => slug(app.project.name) + (printLanguage === ORIGINAL_LANGUAGE ? '' : `-${languageSlug(printLanguage)}`)
  const bleedTag = () => (s.exportBleed ? '-bleed' : '')
  const exporters = () => import('../export/exporters')
  const snap = () => {
    const { cards: all, settings } = inLanguage($state.snapshot(app.project.cards), $state.snapshot(app.project.settings), printTranslation())
    const journal = cardJournal()
    return { cards: resolveCardsRefs(numberedCards(all, all, settings.showCardNumbers), journal), all: resolveCardsRefs(all, journal), settings, images: app.project.images }
  }

  const pngOne = () =>
    runExport('PNG', async () => {
      const card = selectedCard()
      if (!card) return
      const { all, settings, images } = snap()
      const [one] = resolveCardsRefs(numberedCards(all.filter((c) => c.id === card.id), all, settings.showCardNumbers), cardJournal())
      downloadBlob(await (await exporters()).cardPng(one, settings, images, s.exportBleed), `${setSlug()}-card-${slug(card.name)}${bleedTag()}.png`)
    })

  const pngAll = () =>
    runExport('PNG zip', async (onProgress) => {
      const { cards, settings, images } = snap()
      downloadBlob(await (await exporters()).cardsPngZip(cards, settings, images, s.exportBleed, onProgress), `${setSlug()}-cards-png${bleedTag()}.zip`)
    })

  const pdfCards = () =>
    runExport('Card PDF', async (onProgress) => {
      const { cards, settings, images } = snap()
      downloadBlob(await (await exporters()).cardsPdf(cards, settings, images, { withBleed: s.exportBleed, ...printOptions }, onProgress), `${setSlug()}-cards-1-per-page${bleedTag()}.pdf`)
    })

  const pdfGrid = (open: boolean) =>
    runExport(open ? 'Print sheet' : 'Grid PDF', async (onProgress) => {
      const { cards, settings, images } = snap()
      const blob = await (await exporters()).gridPdf(cards, settings, images, printOptions, onProgress)
      if (open) window.open(URL.createObjectURL(blob), '_blank')
      else downloadBlob(blob, `${setSlug()}-cards-${settings.paper}-3x3.pdf`)
    })

  const ownBacks = $derived(backPairs(app.project.cards).size)
  const printOptions = $derived({ useCount: s.exportCopies, doubleSided: s.doubleSidedCharacters })
  const cardHint = $derived(printHint(singleCardItems(app.project.cards, s.cardBacks, printOptions), 1))
  const sheetHint = $derived(printHint(sheetItems(app.project.cards, s.cardBacks, printOptions), grid.cols * grid.rows))
  const groups = $derived(sheetGroups(app.project.cards).sort((a, b) => Number(a.kind !== 'character') - Number(b.kind !== 'character')))
  const selectedGroup = $derived(groups.find((g) => g.id === selectedCard()?.character))

  const sheets = (scope: 'one' | 'all', open: boolean) =>
    runExport('Character sheet PDF', async (onProgress) => {
      const { all, settings, images } = snap()
      const ids = new Set(scope === 'one' ? [selectedGroup?.id] : groups.map((g) => g.id))
      const order = groups.map((g) => g.id)
      const chosen = sheetGroups(all).filter((g) => ids.has(g.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
      if (!chosen.length) return
      const front = chosen[0].front ?? chosen[0].altFront
      const footer = cardBottomLine(front, settings)
      const { characterSheetsPdf } = await import('../sheet/pdf')
      const blob = await characterSheetsPdf(chosen, { paper: settings.paper, images, footer, words: settings.frameWords }, onProgress)
      if (open) window.open(URL.createObjectURL(blob), '_blank')
      else downloadBlob(blob, `${setSlug()}-characters-${settings.paper}-${scope === 'one' ? slug(chosen[0].name) : 'all'}.pdf`)
    })
</script>

{#snippet languagePicker(id: string)}
  {#if languages.length}
    <div class="field">
      <label for={id}>Print in</label>
      <select {id} value={printLanguage} onchange={(e) => (printLanguage = e.currentTarget.value)}>
        {#each [ORIGINAL_LANGUAGE, ...languages] as l (l)}<option value={l}>{l}</option>{/each}
      </select>
      {#if printCheck?.ready}
        <div class="hint">Everything in {printLanguage} is translated.</div>
      {:else if printCheck}
        <div class="warn">{checkSummary(printCheck)}. What's missing prints in English. <button class="check-link" onclick={() => checkDialog.open()}>Check translations</button></div>
      {/if}
    </div>
  {/if}
{/snippet}

<TranslationCheckDialog bind:this={checkDialog} />

<section class="app-panel">
  <h2>Set settings</h2>
  <div class="hint intro">Set info in Edit card can override these for one card.</div>
  <div class="row set-row">
    <div class="field">
      <label for="set-name">Set name ({setEdition() === '1e' ? 'at the top' : 'in the corner'} of every card)</label>
      <input id="set-name" bind:value={app.project.settings.setName} />
    </div>
    <div class="field">
      <label for="set-default-icon">Set icon (square{setEdition() === '1e' ? '' : ', replaces the name'})</label>
      <input id="set-default-icon" list="image-names" bind:value={app.project.settings.setIcon} />
    </div>
    <label class="upload">
      Upload<input id="upload-set-default-icon" type="file" accept="image/*" hidden onchange={(e) => uploadSetImage(e.currentTarget.files, 'setIcon')} />
    </label>
  </div>
  {#if setEdition() === '1e'}
    <div class="row set-row">
      <div class="field">
        <label for="set-logo">Set logo (wide image, replaces the name at the top)</label>
        <input id="set-logo" list="image-names" bind:value={app.project.settings.setLogo} />
      </div>
      <label class="upload">
        Upload<input id="upload-set-logo" type="file" accept="image/*" hidden onchange={(e) => uploadSetImage(e.currentTarget.files, 'setLogo')} />
      </label>
    </div>
    <div class="row icon-adjust">
      <div class="field">
        <label for="logo-scale">Logo scale %</label>
        <div class="slider">
          <input type="range" min="10" max="300" step="1" bind:value={app.project.settings.setLogoScale} />
          <input id="logo-scale" type="number" step="1" bind:value={app.project.settings.setLogoScale} />
        </div>
      </div>
      <div class="field">
        <label for="logo-x">Logo move X %</label>
        <div class="slider">
          <input type="range" min="-100" max="100" step="0.5" bind:value={app.project.settings.setLogoX} />
          <input id="logo-x" type="number" step="0.5" bind:value={app.project.settings.setLogoX} />
        </div>
      </div>
      <div class="field">
        <label for="logo-y">Logo move Y %</label>
        <div class="slider">
          <input type="range" min="-100" max="100" step="0.5" bind:value={app.project.settings.setLogoY} />
          <input id="logo-y" type="number" step="0.5" bind:value={app.project.settings.setLogoY} />
        </div>
      </div>
      <div class="field">
        <label for="logo-rotation">Logo rotate °</label>
        <div class="slider">
          <input type="range" min="-180" max="180" step="0.5" bind:value={app.project.settings.setLogoRotation} />
          <input id="logo-rotation" type="number" step="0.5" bind:value={app.project.settings.setLogoRotation} />
        </div>
      </div>
      <div class="field">
        <button id="logo-reset" onclick={() => Object.assign(app.project.settings, { setLogoScale: 100, setLogoX: 0, setLogoY: 0, setLogoRotation: 0 })}>Reset logo</button>
      </div>
    </div>
  {/if}
  <div class="row icon-adjust">
    <div class="field">
      <label for="icon-scale">Icon scale %</label>
      <div class="slider">
        <input type="range" min="10" max="300" step="1" bind:value={app.project.settings.setIconScale} />
        <input id="icon-scale" type="number" step="1" bind:value={app.project.settings.setIconScale} />
      </div>
    </div>
    <div class="field">
      <label for="icon-x">Icon move X %</label>
      <div class="slider">
        <input type="range" min="-100" max="100" step="0.5" bind:value={app.project.settings.setIconX} />
        <input id="icon-x" type="number" step="0.5" bind:value={app.project.settings.setIconX} />
      </div>
    </div>
    <div class="field">
      <label for="icon-y">Icon move Y %</label>
      <div class="slider">
        <input type="range" min="-100" max="100" step="0.5" bind:value={app.project.settings.setIconY} />
        <input id="icon-y" type="number" step="0.5" bind:value={app.project.settings.setIconY} />
      </div>
    </div>
    <div class="field">
      <label for="icon-rotation">Icon rotate °</label>
      <div class="slider">
        <input type="range" min="-180" max="180" step="0.5" bind:value={app.project.settings.setIconRotation} />
        <input id="icon-rotation" type="number" step="0.5" bind:value={app.project.settings.setIconRotation} />
      </div>
    </div>
    <div class="field">
      <button id="icon-reset" onclick={() => Object.assign(app.project.settings, { setIconScale: 100, setIconX: 0, setIconY: 0, setIconRotation: 0 })}>Reset icon</button>
    </div>
  </div>
  <div class="field">
    <label for="set-template">Card template</label>
    <select id="set-template" value={templateFor(s.template).id} onchange={(e) => (app.project.settings.template = e.currentTarget.value)}>
      {#each templatesOf(setEdition()) as t (t.id)}
        <option value={t.id}>{t.name}</option>
      {/each}
    </select>
  </div>
  {#if setEdition() === '2e'}
  <div class="field">
    <label for="set-journal">Journal (<code>[[entry]]</code> in card text prints its number)</label>
    <select id="set-journal" value={app.project.settings.journalId} onchange={(e) => (app.project.settings.journalId = e.currentTarget.value)}>
      <option value="">None</option>
      {#each journal.list as j (j.id)}
        <option value={j.id}>{j.id === journal.id ? journal.book.name : j.name}</option>
      {/each}
    </select>
  </div>
  {/if}
  <div class="group">
    <h3>Bottom of every card</h3>
    <div class="opts">
      <label class="check"><input id="hide-bottom-line" type="checkbox" bind:checked={app.project.settings.hideBottomLine} /> no line at the bottom</label>
      <label class="check"><input id="show-card-numbers" type="checkbox" bind:checked={app.project.settings.showCardNumbers} /> show card numbers, like 3/12</label>
    </div>
    {#if !s.hideBottomLine}
      <div class="field">
        <label for="licenseLine">Line at the bottom</label>
        <input id="licenseLine" placeholder={COMMUNITY_USE_LINE} bind:value={app.project.settings.licenseLine} />
      </div>
    {/if}
  </div>
  <div class="group">
    <h3>Card back</h3>
    <div class="opts">
      <label class="check" title="Adds mirrored back pages to the sheet PDF, for printing double-sided, flipped on the long edge"><input id="card-backs" type="checkbox" bind:checked={app.project.settings.cardBacks} /> print card backs in the sheet PDF</label>
    </div>
    {#if s.cardBacks || s.doubleSidedCharacters}
      <div class="row set-row">
        <div class="field">
          <label for="back">Card back image</label>
          <input id="back" list="image-names" placeholder="Pathfinder card back" bind:value={app.project.settings.backImage} />
        </div>
        <label class="upload">
          Upload<input id="upload-back" type="file" accept="image/*" hidden onchange={(e) => uploadSetImage(e.currentTarget.files, 'backImage')} />
        </label>
      </div>
    {/if}
  </div>
</section>

<section class="app-panel">
  <h2>Card & print settings</h2>
  <div class="row">
    <div class="field">
      <label for="maxImagePx">Max art size px (long side)</label>
      <input id="maxImagePx" type="number" min="500" step="100" bind:value={app.project.settings.maxImagePx} />
      <div class="hint">New images are scaled down to this and saved as WebP. 2100 covers a full card at 600 DPI.</div>
    </div>
  </div>

  <div class="size">
    <label class="check" title="Default: poker size (63.5 x 88.9 mm), 3 mm bleed, 300 DPI"><input type="checkbox" checked={showSize} disabled={!sizeIsDefault} onchange={(e) => (overrideSize = e.currentTarget.checked)} /> override card size</label>
    {#if showSize}
      <div class="field">
        <label for="size">Card size</label>
        <select id="size" value={sizeKey} onchange={(e) => pickSize(e.currentTarget.value)}>
          {#each CARD_SIZES as c (c.label)}
            <option value={c.label}>{c.label}</option>
          {/each}
          <option value="custom" disabled>Custom</option>
        </select>
      </div>
      <div class="row">
        <div class="field">
          <label for="w">Width mm</label>
          <input id="w" type="number" step="0.1" bind:value={app.project.settings.cardWidthMm} />
        </div>
        <div class="field">
          <label for="h">Height mm</label>
          <input id="h" type="number" step="0.1" bind:value={app.project.settings.cardHeightMm} />
        </div>
        <div class="field">
          <label for="bleed">Bleed mm</label>
          <input id="bleed" type="number" step="0.5" min="0" bind:value={app.project.settings.bleedMm} />
        </div>
        <div class="field">
          <label for="dpi">DPI</label>
          <select id="dpi" bind:value={app.project.settings.dpi}>
            <option value={150}>150</option>
            <option value={300}>300</option>
            <option value={600}>600</option>
          </select>
        </div>
      </div>
      {#if !sizeIsDefault}<button class="reset" onclick={resetSize}>Reset to default</button>{/if}
    {/if}
  </div>
</section>

<section class="app-panel">
  <h2>Export</h2>
  {@render languagePicker('language-export')}
  <div class="opts">
    <label class="check"><input type="checkbox" bind:checked={app.project.settings.exportBleed} /> include bleed (PNG / card PDF)</label>
    <label class="check"><input type="checkbox" bind:checked={app.project.settings.exportCopies} /> repeat by copies (PDFs)</label>
    <label class="check" title="Linked cards print back to back like the real ones: front with skills, role with role, alt front with alt role. An odd role gets the card back."><input type="checkbox" bind:checked={app.project.settings.doubleSidedCharacters} /> double-sided characters (PDFs)</label>
  </div>
  {#if s.doubleSidedCharacters}
    <div class="hint">Character front + skills, role 1 + role 2 (an odd last role gets the card back), alt front + alt role print as one double-sided card, on mirrored back pages. Only linked cards pair up.</div>
  {/if}
  {#if ownBacks}
    <div class="hint">{ownBacks} card{ownBacks > 1 ? 's have' : ' has'} another card as the back (Edit card). The PDFs print {ownBacks > 1 ? 'them' : 'it'} double-sided.</div>
  {/if}
  <div class="buttons">
    <button onclick={pngOne} disabled={busy || !app.selectedId}>PNG (this card)</button>
    <button onclick={pngAll} disabled={busy || !app.project.cards.length}>PNG zip (all)</button>
    <button onclick={pdfCards} disabled={busy || !app.project.cards.length}>PDF, 1 card / page</button>
  </div>
  {#if cardHint}<div class="hint">1 card / page: {cardHint}</div>{/if}
</section>

<section class="app-panel">
  <h2>3x3 print sheet</h2>
  {@render languagePicker('language-grid')}
  <div class="row">
    <div class="field">
      <label for="paper">Paper</label>
      <select id="paper" bind:value={app.project.settings.paper}>
        {#each Object.entries(PAPER_MM) as [k, p] (k)}
          <option value={k as PaperSize}>{p.label}</option>
        {/each}
      </select>
    </div>
    <div class="field" style:flex="0 0 90px">
      <label for="gap">Gap mm</label>
      <input id="gap" type="number" step="0.5" min="0" bind:value={app.project.settings.gridGapMm} />
    </div>
  </div>
  <div class="opts">
    <label class="check"><input type="checkbox" bind:checked={app.project.settings.gridBleed} /> bleed on sheet</label>
    <label class="check"><input type="checkbox" bind:checked={app.project.settings.cutMarks} /> cut marks</label>
  </div>
  {#if !grid.fits}
    <div class="warn">
      3x3 at {grid.cellW.toFixed(1)} x {grid.cellH.toFixed(1)} mm doesn't fit {PAPER_MM[s.paper].label} with margins.
      Drop the sheet bleed or the gap.
    </div>
  {/if}
  <div class="buttons">
    <button class="primary" onclick={() => pdfGrid(false)} disabled={busy || !app.project.cards.length}>Download sheet PDF</button>
    <button onclick={() => pdfGrid(true)} disabled={busy || !app.project.cards.length}>Open to print</button>
  </div>
  <div class="hint">Print at 100% / "actual size", never "fit to page". {sheetHint}</div>
</section>

<section class="app-panel">
  <h2>Character sheets</h2>
  {@render languagePicker('language-sheets')}
  <div class="field">
    <label for="sheet-paper">Paper</label>
    <select id="sheet-paper" bind:value={app.project.settings.paper}>
      {#each Object.entries(PAPER_MM) as [k, p] (k)}
        <option value={k as PaperSize}>{p.label}</option>
      {/each}
    </select>
  </div>
  <div class="buttons">
    <button onclick={() => sheets('one', false)} disabled={busy || !selectedGroup}>{selectedGroup ? `Download ${selectedGroup.name}` : 'Download (select a linked card)'}</button>
    <button onclick={() => sheets('one', true)} disabled={busy || !selectedGroup}>Print {selectedGroup?.name ?? 'selected'}</button>
  </div>
  <div class="buttons">
    <button class="primary" onclick={() => sheets('all', false)} disabled={busy || !groups.length}>Download all ({groups.length})</button>
    <button onclick={() => sheets('all', true)} disabled={busy || !groups.length}>Print all</button>
  </div>
  <div class="hint">
    {#if groups.length}All: {groups.map((g) => (g.kind === 'character' ? g.name : `${g.name} (${KIND_NOUN[g.kind]})`)).join(', ')}.{/if}
    One page per character: front, skills and 2 roles, more roles go on extra pages. Alt roles get their own page. Link cards in Edit card to add them here; art comes from the front.
  </div>
</section>

<style>
  .check-link { padding: 0; border: none; background: none; color: var(--accent); font-size: inherit; font-weight: 600; }
  .check-link:hover:not(:disabled) { background: none; text-decoration: underline; }
  .opts { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-bottom: 10px; }
  .buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 6px; }
  .intro { margin: 0 0 10px; }
  .group { border-top: 1px solid var(--line); padding-top: 10px; margin-top: 4px; }
  .group h3 { font-size: 14px; margin: 0 0 8px; color: var(--text); }
  .set-row { align-items: flex-end; }
  .icon-adjust { flex-wrap: wrap; }
  .icon-adjust > .field { flex: 1 1 40%; min-width: 0; }
  .icon-adjust > .field:last-child { flex: 1 0 100%; }
  .slider { display: flex; gap: 6px; align-items: center; }
  .slider input[type="range"] { flex: 1; min-width: 0; padding: 0; }
  .slider input[type="number"] { width: 4.5em; flex: 0 0 auto; }
  .set-row > .field { min-width: 0; }
  .set-row > .upload { flex: 0 0 auto; margin-bottom: 10px; }
  .size { border-top: 1px solid var(--line); padding-top: 10px; }
  .size .field { margin-top: 10px; }
  .reset { margin-bottom: 4px; }
</style>
