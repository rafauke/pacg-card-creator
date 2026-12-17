<script lang="ts">
  import { askConfirm } from '../ask.svelte'
  import { tick, untrack } from 'svelte'
  import '@fontsource/roboto-condensed/400.css'
  import '@fontsource/roboto-condensed/400-italic.css'
  import '@fontsource/roboto-condensed/700.css'
  import '@fontsource/roboto-condensed/700-italic.css'
  import '@fontsource/oswald/500.css'
  import '@fontsource/oswald/700.css'
  import '../storybook/storybook.css'
  import { pageIndexForLine, pageMarkup, parseStorybookFull, type StoryPage } from '../storybook/markdown'
  import {
    cardIndexFor,
    cardSetById,
    cardSetIdFor,
    createCardInSet,
    ensureCardSet,
    journal,
    journalUsers,
    linkedJournal,
    openCard,
    releaseImageUrls,
    setArtUrls,
    setLowInk,
    ui,
    type Shelf,
  } from '../storybook/state.svelte'
  import CardThumb from './CardThumb.svelte'
  import { groupMentions, mentionType } from '../storybook/cardGroups'
  import type { CardMention } from '../storybook/cardLinks'
  import { journalPageForLine, layoutJournal, type JournalLayout } from '../storybook/journalPages'
  import { parseKeywords } from '../storybook/journal'
  import { DEFAULT_JOURNAL_COLUMNS, type JournalColumns } from '../storybook/file'
  import { DEFAULT_STORY_COLORS, STORY_COLOR_KEYS, STORY_COLOR_LABELS, STORY_COLOR_PRESETS, fullColors, isPresetActive, normalizeColors, setStoryColor, type StoryColorKey, type StoryColorPreset } from '../storybook/colors'
  import { deleteOwnPreset, ownPresets, saveOwnPreset } from '../storybook/colorPresets.svelte'
  import { STORY_PAGE_SIZES, type StoryPageSize } from '../storybook/pageSize'
  import { app } from '../state.svelte'
  import { exportJob, runExport } from '../export/job.svelte'
  import { downloadBlob, slug } from '../io/download'
  import { bookletSpreads } from '../storybook/booklet'
  import StorybookReader from './StorybookReader.svelte'

  let { shelf }: { shelf: Shelf } = $props()

  let container: HTMLDivElement
  let width = $state(0)
  let overflowing = $state<number[]>([])
  let pane: HTMLDivElement
  let colorsMenu: HTMLDetailsElement
  let colorsPanel: HTMLDivElement
  let colorsOpen = $state(false)
  let colorsShift = $state(0)
  const busy = $derived(!!exportJob.text)
  let reading = $state<{ name: string; pages: StoryPage[] }[] | null>(null)
  let journalLayout = $state<JournalLayout | null>(null)

  const isJournal = $derived(shelf.kind === 'journal')
  let setArt = $state.raw<Record<string, string>>({})
  const lookup = (owner: Shelf, images: Record<string, string>, art: Record<string, string>) => (name: string) => (images[name] ? owner.imageUrl(images[name]) : art[name])
  const linked = $derived(isJournal ? null : linkedJournal())
  const usedSetArt = $derived.by(() => {
    const text = `${shelf.book.markdown}\n${linked?.markdown ?? ''}`
    return JSON.stringify(Object.entries(app.project.images).filter(([name]) => text.includes(name)))
  })

  $effect(() => {
    const used = JSON.parse(usedSetArt) as [string, string][]
    let stale = false
    setArtUrls.load(used.map(([, src]) => src)).then(() => {
      if (!stale) setArt = Object.fromEntries(used.map(([name, src]) => [name, setArtUrls.urlOf(src)]))
    })
    return () => {
      stale = true
    }
  })

  $effect(() => {
    void shelf.id
    const used = (JSON.parse(usedSetArt) as [string, string][]).map(([, src]) => src)
    if (!busy && !reading) untrack(() => releaseImageUrls(used))
  })

  const cardSetId = $derived(cardSetIdFor(shelf))
  const cardProject = $derived(cardSetById(cardSetId))
  const cards = $derived(cardIndexFor(cardProject))
  const cardSetName = $derived(app.sets.find((m) => m.id === cardSetId)?.name ?? '')
  let hover = $state<{ id: string; x: number; y: number } | null>(null)
  const hoverCard = $derived(hover && cardProject ? (cardProject.cards.find((c) => c.id === hover!.id) ?? null) : null)

  $effect(() => ensureCardSet(cardSetId))

  $effect(() => {
    if (!colorsOpen || !width) return
    const roomRight = pane.getBoundingClientRect().right - colorsMenu.getBoundingClientRect().left - 8
    colorsShift = Math.min(0, roomRight - colorsPanel.offsetWidth)
  })

  const linkMissing = $derived(!isJournal && !!shelf.book.journalId && !journal.list.some((m) => m.id === shelf.book.journalId))
  const parsed = $derived(
    isJournal
      ? null
      : parseStorybookFull(
          shelf.book.markdown,
          lookup(shelf, shelf.book.images, setArt),
          linked?.numbers ? new Map(Object.entries(linked.numbers)) : undefined,
          linked ? parseKeywords(linked.markdown) : undefined,
          cards,
        ),
  )
  const pages = $derived(parsed ? parsed.pages : (journalLayout?.pages ?? []))
  const warnings = $derived(parsed ? parsed.warnings : (journalLayout?.parse.warnings ?? []))
  const mentions = $derived(parsed ? parsed.cards : (journalLayout?.parse.cards ?? []))
  const missingCards = $derived(mentions.filter((m) => m.status === 'missing'))
  const cardGroups = $derived(groupMentions(shelf.book.markdown, mentions))
  const cardTypes = $derived.by(() => {
    const counts = new Map<string, number>()
    for (const m of mentions) counts.set(mentionType(m), (counts.get(mentionType(m)) ?? 0) + 1)
    return [...counts].sort((a, b) => a[0].localeCompare(b[0]))
  })
  let cardFilter = $state('')
  let typeFilter = $state<string[]>([])
  const filtering = $derived(!!cardFilter.trim() || typeFilter.length > 0)
  const shownGroups = $derived.by(() => {
    const words = cardFilter.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const keep = (m: CardMention) => {
      const type = mentionType(m)
      if (typeFilter.length && !typeFilter.includes(type)) return false
      const text = `${m.name} ${type}`.toLowerCase()
      return words.every((w) => text.includes(w))
    }
    return cardGroups.map((g) => ({ ...g, shown: g.mentions.filter(keep) })).filter((g) => g.shown.length)
  })

  function toggleType(type: string) {
    typeFilter = typeFilter.includes(type) ? typeFilter.filter((t) => t !== type) : [...typeFilter, type]
  }
  const booklet = $derived(shelf.book.settings.layout === 'booklet')
  const pageMm = $derived(STORY_PAGE_SIZES[shelf.book.settings.pageSize])
  const zoom = $derived(width ? Math.min(1.4, (width - 24) / (((pageMm.w * 96) / 25.4) * (booklet ? 2 : 1))) : 1)
  const spreads = $derived(booklet ? bookletSpreads(pages.length) : [])
  const markupOpts = $derived({ lowInk: ui.lowInk, layout: shelf.book.settings.layout, pageSize: shelf.book.settings.pageSize, colors: shelf.book.settings.colors })

  function setColor(key: StoryColorKey, value: string) {
    const colors = setStoryColor($state.snapshot(shelf.book.settings.colors), key, value)
    if (colors) shelf.book.settings.colors = colors
    else delete shelf.book.settings.colors
  }

  const bookColors = $derived(fullColors(shelf.book.settings.colors))
  const colorsAreSaved = $derived([{ name: '', colors: DEFAULT_STORY_COLORS }, ...STORY_COLOR_PRESETS, ...ownPresets.list].some((p) => isPresetActive(p, bookColors)))

  function pickPreset(preset: StoryColorPreset) {
    shelf.book.settings.colors = normalizeColors(preset.colors)
  }

  function resetColors() {
    delete shelf.book.settings.colors
  }
  const activePage = $derived(
    isJournal ? (journalLayout ? journalPageForLine(journalLayout, shelf.caretLine, pageIndexForLine) : 0) : pageIndexForLine(pages, shelf.caretLine),
  )

  $effect(() => {
    if (!isJournal) return
    const markdown = shelf.book.markdown
    const numbers = $state.snapshot(shelf.book.numbers) ?? {}
    const images = $state.snapshot(shelf.book.images)
    const opts = { ...markupOpts }
    const name = shelf.book.name
    const columns = shelf.book.settings.columns ?? DEFAULT_JOURNAL_COLUMNS
    const index = cards
    const art = setArt
    let stale = false
    layoutJournal(markdown, lookup(shelf, images, art), numbers, opts, name, columns, index).then((layout) => {
      if (!stale) journalLayout = layout
    })
    return () => {
      stale = true
    }
  })

  async function openReader() {
    const books = [{ name: shelf.book.name, pages, colors: markupOpts.colors }]
    if (linked) {
      const opts = { ...markupOpts, colors: linked.settings.colors }
      const layout = await layoutJournal(linked.markdown, lookup(journal, linked.images, setArt), linked.numbers ?? {}, opts, linked.name, linked.settings.columns, cards)
      books.push({ name: linked.name, pages: layout.pages, colors: opts.colors })
    }
    reading = books
  }

  const keywordStoreKey = $derived.by(() => {
    const id = isJournal ? shelf.id : shelf.book.journalId
    return id ? `pacg-keywords:${id}` : ''
  })

  function setCardSet(id: string) {
    if (id) shelf.book.cardSetId = id
    else delete shelf.book.cardSetId
  }

  function cardTarget(e: Event): HTMLElement | null {
    return (e.target as HTMLElement).closest<HTMLElement>('.sb-card[data-card]')
  }

  function onPreviewOver(e: PointerEvent) {
    const el = cardTarget(e)
    if (!el) {
      hover = null
      return
    }
    const box = el.getBoundingClientRect()
    const right = box.right + 260 < window.innerWidth
    hover = { id: el.dataset.card!, x: right ? box.right + 8 : Math.max(8, box.left - 248), y: Math.max(8, Math.min(box.top - 40, window.innerHeight - 360)) }
  }

  function onPreviewClick(e: MouseEvent) {
    const el = cardTarget(e)
    if (!el || !cardSetId) return
    hover = null
    openCard(cardSetId, el.dataset.card!, shelf.book.name)
  }

  function createCard(name: string, type: string) {
    if (cardSetId) createCardInSet(cardSetId, name, type, shelf.book.name)
  }

  function setJournal(id: string) {
    if (id) shelf.book.journalId = id
    else delete shelf.book.journalId
  }

  async function reshuffle() {
    const id = shelf.id
    const users = journalUsers(shelf.id)
    const used = users.length ? `Used by ${users.join(' and ')}; they follow on screen, but` : 'Linked storybooks and card sets follow on screen, but'
    const confirmed = await askConfirm({
      title: 'Deal all entry numbers again?',
      text: `${used} anything already printed will point to the wrong entries.`,
      confirmLabel: 'Deal again',
    })
    if (confirmed && id === shelf.id) shelf.reshuffle()
  }

  function measureOverflow() {
    if (!container) return
    overflowing = [...container.querySelectorAll<HTMLElement>('.slot[data-index]')].flatMap((slot) => {
      const body = slot.querySelector<HTMLElement>('.sb-body')
      return body && body.scrollHeight > body.clientHeight + 1 ? [Number(slot.dataset.index)] : []
    })
  }

  $effect(() => {
    void pages
    void zoom
    void ui.lowInk
    void booklet
    void markupOpts
    tick().then(measureOverflow)
  })

  $effect(() => {
    document.fonts.addEventListener('loadingdone', measureOverflow)
    return () => document.fonts.removeEventListener('loadingdone', measureOverflow)
  })

  $effect(() => {
    const index = activePage
    tick().then(() => {
      const el = container?.querySelector<HTMLElement>(`.slot[data-index="${index}"]`)
      if (!el) return
      const box = el.getBoundingClientRect()
      const view = container.getBoundingClientRect()
      if (box.bottom < view.top + 40 || box.top > view.bottom - 40) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
  })

  const exportPdf = (lowInk: boolean) =>
    runExport(`${shelf.Noun} PDF`, async (onProgress) => {
      const name = slug(shelf.book.name || shelf.noun)
      const { storybookPdf } = await import('../storybook/pdf')
      const blob = await storybookPdf(pages, { ...$state.snapshot(shelf.book.settings), lowInk }, onProgress)
      downloadBlob(blob, `${name}${lowInk ? '-low-ink' : ''}.pdf`)
      return `Exported ${pages.length} page(s)${lowInk ? ' (low ink)' : ''}`
    })
</script>

{#snippet presetButton(preset: StoryColorPreset)}
  {@const active = isPresetActive(preset, shelf.book.settings.colors)}
  <button class="preset" class:active aria-pressed={active} title={preset.name} onclick={() => pickPreset(preset)}>
    <span class="strip">{#each STORY_COLOR_KEYS as key (key)}<i style="background:{preset.colors[key]}"></i>{/each}</span>
    <span class="name">{preset.name}</span>
  </button>
{/snippet}

{#snippet cardItem(m: CardMention)}
  <li class:missing={m.status === 'missing'}>
    {#if m.status === 'missing'}
      <span>{m.name}{m.type ? ` (${m.type})` : ''}</span>
      <button onclick={() => createCard(m.name, m.type)} title="Add this card to {cardSetName} and open it">Create</button>
    {:else}
      <button class="link" onclick={() => openCard(cardSetId!, m.matches[0].id, shelf.book.name)}>{m.name}</button>
      <span class="type">{m.matches[0].type}</span>
    {/if}
  </li>
{/snippet}

{#if reading}
  <StorybookReader books={reading} opts={markupOpts} {pageMm} start={activePage} keywordKey={keywordStoreKey} onclose={() => (reading = null)} />
{/if}

{#if hover && hoverCard && cardProject}
  <div class="card-hover" style="left:{hover.x}px; top:{hover.y}px">
    <CardThumb card={hoverCard} project={cardProject} />
    <span>Click to edit</span>
  </div>
{/if}

<div class="pane" bind:this={pane}>
  <div class="bar">
    <label class="field">Layout
      <select bind:value={shelf.book.settings.layout}>
        <option value="single">Single pages</option>
        <option value="booklet">Booklet (mirrored margins)</option>
      </select>
    </label>
    <label class="field">Page size
      <select bind:value={shelf.book.settings.pageSize}>
        {#each Object.entries(STORY_PAGE_SIZES) as [id, size] (id)}
          <option value={id as StoryPageSize}>{size.label}</option>
        {/each}
      </select>
    </label>
    {#if isJournal}
      <label class="field" title="Columns of entries on each page">Columns
        <select value={shelf.book.settings.columns ?? DEFAULT_JOURNAL_COLUMNS} onchange={(e) => (shelf.book.settings.columns = Number(e.currentTarget.value) as JournalColumns)}>
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>
      </label>
      <button onclick={reshuffle} disabled={!!shelf.book.locked} title={shelf.book.locked ? 'Numbers are locked' : 'Deal all entry numbers again'}>Reshuffle</button>
      <label class="check" title="Existing numbers never change; new entries get the next number. Turn on once you've printed.">
        <input type="checkbox" checked={!!shelf.book.locked} onchange={(e) => (shelf.book.locked = e.currentTarget.checked || undefined)} /> lock numbers
      </label>
    {:else}
      <label class="field">Journal
        <select value={shelf.book.journalId ?? ''} onchange={(e) => setJournal(e.currentTarget.value)}>
          <option value="">None</option>
          {#each journal.list as j (j.id)}
            <option value={j.id}>{j.id === journal.id ? journal.book.name : j.name}</option>
          {/each}
        </select>
      </label>
    {/if}
    <label class="field" title="Card set for <<Card name>> links. Auto uses the set linked to the same journal.">Cards
      <select value={shelf.book.cardSetId ?? ''} onchange={(e) => setCardSet(e.currentTarget.value)}>
        <option value="">Auto{!shelf.book.cardSetId && cardSetName ? ` (${cardSetName})` : ''}</option>
        {#each app.sets as set (set.id)}
          <option value={set.id}>{set.id === app.setId ? app.project.name : set.name}</option>
        {/each}
      </select>
    </label>
    <details class="colors" bind:this={colorsMenu} bind:open={colorsOpen}>
      <summary title="Colors of the page band, bars, boxes and paper">Colors
        {#each STORY_COLOR_KEYS as key (key)}<i style="background:{shelf.book.settings.colors?.[key] ?? DEFAULT_STORY_COLORS[key]}"></i>{/each}
      </summary>
      <div class="swatches" bind:this={colorsPanel} style:left="{colorsShift}px">
        <div class="presets" role="group" aria-label="Color presets">
          {#each STORY_COLOR_PRESETS as preset (preset.name)}{@render presetButton(preset)}{/each}
        </div>
        {#if ownPresets.list.length}
          <div class="presets" role="group" aria-label="Your presets">
            <span class="presets-title">Your presets</span>
            {#each ownPresets.list as preset (preset.name)}
              <div class="own">
                {@render presetButton(preset)}
                <button class="delete" aria-label="Delete the preset {preset.name}" title="Delete this preset" onclick={() => deleteOwnPreset(preset)}>x</button>
              </div>
            {/each}
          </div>
        {/if}
        {#each STORY_COLOR_KEYS as key (key)}
          <label title={STORY_COLOR_LABELS[key].title}>
            <input type="color" value={shelf.book.settings.colors?.[key] ?? DEFAULT_STORY_COLORS[key]} oninput={(e) => setColor(key, e.currentTarget.value)} />
            {STORY_COLOR_LABELS[key].label}
          </label>
        {/each}
        <button onclick={() => saveOwnPreset($state.snapshot(bookColors))} disabled={colorsAreSaved} title={colorsAreSaved ? 'Change a color first; these colors are already a preset' : 'Keep these colors to use in other storybooks and journals'}>Save as preset</button>
        <button onclick={resetColors} disabled={!shelf.book.settings.colors}>Reset to default</button>
      </div>
    </details>
    <button onclick={openReader} disabled={!pages.length} title="Full screen, turn pages like a book">Read</button>
    <button class="primary" disabled={busy} onclick={() => exportPdf(false)}>PDF</button>
    <button disabled={busy} onclick={() => exportPdf(true)}>Low-ink PDF</button>
    <label class="check"><input type="checkbox" checked={ui.lowInk} onchange={(e) => setLowInk(e.currentTarget.checked)} /> low-ink preview</label>
  </div>
  <div
    class="preview"
    role="presentation"
    bind:this={container}
    bind:clientWidth={width}
    onpointerover={onPreviewOver}
    onpointerleave={() => (hover = null)}
    onclick={onPreviewClick}
    onscroll={() => (hover = null)}
  >
    {#if overflowing.length}
      <p class="warn">Text runs past the bottom of page {overflowing.map((i) => i + 1).join(', ')}. Add a <code>\page</code> break or shorten it.</p>
    {/if}
    {#if linkMissing}
      <p class="warn">The linked journal was deleted. Pick another one above.</p>
    {/if}
    {#each warnings as w (w)}
      <p class="warn">{w}</p>
    {/each}
    {#if mentions.length}
      <details class="cards-needed" open={missingCards.length > 0}>
        <summary>
          Cards: {mentions.length} named{#if cardSetId}, {missingCards.length ? `${missingCards.length} not made yet` : 'all made'}{/if}
        </summary>
        {#if !cardSetId}
          <p>Pick a card set in "Cards" above (or link a set to the same journal) to check them.</p>
        {:else if !cardProject}
          <p>Loading the card set...</p>
        {:else}
          {#if missingCards.length}
            <h4>Not made yet</h4>
            <ul>
              {#each missingCards as m (m.name + '|' + m.type)}
                {@render cardItem(m)}
              {/each}
            </ul>
          {/if}
          <div class="card-filter">
            <input type="search" placeholder="Filter by name or type" bind:value={cardFilter} />
            {#if cardTypes.length > 1}
              <div class="chips">
                {#each cardTypes as [type, count] (type)}
                  <button class="chip" class:on={typeFilter.includes(type)} onclick={() => toggleType(type)}>{type} <span>{count}</span></button>
                {/each}
                {#if typeFilter.length}<button class="chip clear" onclick={() => (typeFilter = [])}>clear</button>{/if}
              </div>
            {/if}
          </div>
          {#each shownGroups as g (g.label)}
            {@const missing = g.mentions.filter((m) => m.status === 'missing').length}
            <details class="card-group" open={filtering || missing > 0}>
              <summary>
                {g.label} <span class="count">{filtering ? `${g.shown.length} of ${g.mentions.length}` : g.mentions.length}</span>
                {#if missing}<span class="bad">{missing} not made</span>{/if}
              </summary>
              <ul>
                {#each g.shown as m (m.name + '|' + m.type)}
                  {@render cardItem(m)}
                {/each}
              </ul>
            </details>
          {:else}
            <p>No cards match.</p>
          {/each}
        {/if}
      </details>
    {/if}
    {#if booklet}
      <p class="hint">
        {pages.length} page{pages.length === 1 ? '' : 's'}{#if pages.length % 4}; folded booklets need a multiple of 4{/if}.
      </p>
      {#each spreads as spread, s (s)}
        <div class="spread" class:cover={s === 0 || s === spreads.length - 1} style="zoom:{zoom}; --page-w:{pageMm.w}mm; --page-h:{pageMm.h}mm">
          {#each spread as cell, c (c)}
            {#if cell.kind === 'page'}
              <div class="slot" class:active={cell.index === activePage} data-index={cell.index}>
                {@html pageMarkup(pages[cell.index], cell.index, markupOpts)}
              </div>
            {:else}
              <div class="none"></div>
            {/if}
          {/each}
        </div>
      {/each}
    {:else}
      {#each pages as page, i (i)}
        <div class="slot" class:active={i === activePage} data-index={i} style="zoom:{zoom}">
          {@html pageMarkup(page, i, markupOpts)}
        </div>
      {/each}
    {/if}
  </div>
</div>

<style>
  .pane { display: flex; flex-direction: column; height: 100%; }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 14px 14px 10px 0;
  }
  .bar select { width: auto; }
  .field { display: flex; align-items: center; gap: 6px; margin: 0; }
  .colors { position: relative; }
  .colors summary { cursor: pointer; display: flex; align-items: center; gap: 2px; list-style: none; padding: 4px 8px; background: var(--panel-2); border: 1px solid var(--line-strong); border-radius: 2px; }
  .colors summary::-webkit-details-marker { display: none; }
  .colors summary i:first-of-type { margin-left: 6px; }
  .colors summary i { width: 10px; height: 14px; border-radius: 2px; border: 1px solid rgba(0, 0, 0, 0.4); }
  .swatches { max-height: 70vh; overflow-y: auto; position: absolute; z-index: 20; top: calc(100% + 4px); display: grid; gap: 6px; padding: 8px 10px; width: 270px; max-width: 90vw; background: var(--panel); border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
  .presets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; padding-bottom: 8px; border-bottom: 1px solid var(--line); }
  .preset { display: grid; min-width: 0; gap: 4px; padding: 5px 7px; font-size: 12px; text-align: left; white-space: nowrap; }
  .presets-title { grid-column: 1 / -1; color: var(--muted); font-size: 12px; }
  .own { position: relative; display: grid; min-width: 0; }
  .own .preset { padding-right: 28px; }
  .own .delete { position: absolute; top: 4px; right: 4px; padding: 0 6px; font-size: 12px; }
  .preset .name { overflow: hidden; text-overflow: ellipsis; }
  .preset.active { border-color: var(--accent); }
  .strip { display: flex; height: 14px; border-radius: 2px; overflow: hidden; }
  .strip i { flex: 1; }
  .swatches label { display: flex; align-items: center; gap: 8px; margin: 0; white-space: nowrap; }
  .swatches input[type='color'] { width: 32px; height: 22px; padding: 0; border: none; background: none; cursor: pointer; }
  .preview {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    background: var(--table);
  }
  .slot { outline: 2px solid transparent; outline-offset: 3px; }
  .slot.active { outline-color: #fff; }
  .warn, .hint { margin: 0; align-self: stretch; padding: 5px 10px; background: var(--panel); }
  .spread { position: relative; display: flex; }
  .spread::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 8mm;
    transform: translateX(-50%);
    background: linear-gradient(to right, transparent, rgba(0, 0, 0, 0.22) 50%, transparent);
    pointer-events: none;
  }
  .spread.cover::after { display: none; }
  .spread .slot { outline-offset: -2px; }
  .spread :global(.sb-page) { box-shadow: none; }
  .none { width: var(--page-w); height: var(--page-h); flex: none; }
  code { font-size: 12px; }
  .preview :global(.sb-card[data-card]) { cursor: pointer; text-decoration: underline dotted; text-underline-offset: 2px; }
  .preview :global(.sb-card[data-card]:hover) { background: rgba(240, 180, 60, 0.35); }
  .preview :global(.sb-card.missing) { text-decoration: underline wavy rgba(200, 40, 40, 0.8); text-underline-offset: 2px; }
  .card-hover { position: fixed; z-index: 50; pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .card-hover span { font-size: 11px; color: var(--muted); background: var(--panel); padding: 1px 6px; }
  .cards-needed { align-self: stretch; background: var(--panel); padding: 6px 10px; font-size: 13px; }
  .cards-needed summary { cursor: pointer; }
  .cards-needed p { margin: 6px 0 0; color: var(--muted); }
  .cards-needed ul { list-style: none; margin: 6px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 2px 12px; }
  .cards-needed li { display: flex; align-items: center; gap: 6px; min-height: 26px; }
  .cards-needed li.missing span { color: var(--danger); }
  .cards-needed .type { color: var(--muted); font-size: 11px; }
  .cards-needed .link { background: none; border: none; padding: 0; color: var(--text); text-decoration: underline dotted; cursor: pointer; }
  .cards-needed li button:not(.link) { padding: 1px 8px; font-size: 12px; }
  .cards-needed h4 { margin: 8px 0 0; font-size: 12px; color: var(--danger); font-weight: 600; }
  .card-filter { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin: 8px 0 4px; }
  .card-filter input { width: 220px; }
  .chips { display: flex; flex-wrap: wrap; gap: 4px; }
  .chip { padding: 1px 8px; font-size: 12px; }
  .chip span { color: var(--muted); }
  .chip.on { background: var(--button); color: #fff; border-color: var(--button); }
  .chip.on span { color: inherit; }
  .chip.clear { background: none; color: var(--muted); }
  .card-group { margin-top: 4px; border-top: 1px solid var(--line); padding-top: 4px; }
  .card-group summary { cursor: pointer; }
  .card-group .count { color: var(--muted); font-size: 12px; margin-left: 4px; }
  .card-group .bad { color: var(--danger); font-size: 12px; margin-left: 6px; }
  .card-group ul { margin-left: 14px; }
</style>
