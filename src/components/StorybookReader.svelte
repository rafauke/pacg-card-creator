<script lang="ts">
  import { askConfirm } from '../ask.svelte'
  import { onMount, tick, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { pageMarkup, type StoryLayout, type StoryPage } from '../storybook/markdown'
  import type { StoryPageSize } from '../storybook/pageSize'
  import { readerViews, viewOfPage } from '../storybook/reader'
  import type { StoryColors } from '../storybook/colors'

  let {
    books,
    opts,
    pageMm,
    start = 0,
    keywordKey = '',
    onclose,
  }: {
    books: { name: string; pages: StoryPage[]; colors?: StoryColors }[]
    opts: { lowInk: boolean; layout: StoryLayout; pageSize: StoryPageSize }
    pageMm: { w: number; h: number }
    start?: number
    keywordKey?: string
    onclose: () => void
  } = $props()

  let root: HTMLDivElement
  let stage: HTMLDivElement
  let winW = $state(0)
  let winH = $state(0)
  let bookIndex = $state(0)
  let places = $state(untrack(() => books.map((_, i) => (i === 0 ? start : 0))))
  let history = $state<{ book: number; page: number }[]>([])
  let swipeX: number | null = null
  let got = $state<string[]>(untrack(() => loadKeywords(keywordKey)))

  function loadKeywords(key: string): string[] {
    if (!key) return []
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(raw) ? raw.filter((k): k is string => typeof k === 'string') : []
    } catch {
      return []
    }
  }

  function saveKeywords() {
    if (keywordKey) localStorage.setItem(keywordKey, JSON.stringify(got))
  }

  function toggleKeyword(key: string) {
    got = got.includes(key) ? got.filter((k) => k !== key) : [...got, key]
    saveKeywords()
  }

  async function clearKeywords() {
    if (!(await askConfirm({ title: 'Clear all crossed-off keywords?', text: 'Do this when you start the adventure again.', confirmLabel: 'Clear keywords' }))) return
    got = []
    saveKeywords()
  }

  const hasSheet = $derived(books.some((b) => b.pages.some((p) => p.html.includes('sb-keyword-sheet'))))

  $effect(() => {
    void viewIndex
    void bookIndex
    const marked = new Set(got)
    tick().then(() => {
      for (const li of stage?.querySelectorAll<HTMLElement>('.sb-keyword-sheet li[data-keyword]') ?? []) li.classList.toggle('got', marked.has(li.dataset.keyword!))
    })
  })

  const BAR = 52
  const pages = $derived(books[bookIndex]?.pages ?? [])
  const page = $derived(places[bookIndex] ?? 0)
  const pagePx = $derived({ w: (pageMm.w * 96) / 25.4, h: (pageMm.h * 96) / 25.4 })
  const spreads = $derived(winW > winH && pages.length > 1)
  const views = $derived(readerViews(pages.length, spreads))
  const viewIndex = $derived(viewOfPage(views, page))
  const view = $derived(views[viewIndex] ?? [])
  const zoom = $derived(Math.max(0.1, Math.min((winW - 32) / (pagePx.w * (spreads ? 2 : 1)), (winH - BAR - 24) / pagePx.h)))
  const label = $derived(view.length > 1 ? `${view[0] + 1}-${view.at(-1)! + 1}` : `${(view[0] ?? 0) + 1}`)
  const placeholder = $derived(spreads && view.length === 1 ? (view[0] === 0 ? 'before' : 'after') : '')

  function setPage(target: number) {
    places[bookIndex] = target
  }

  function go(delta: number) {
    const next = views[Math.max(0, Math.min(views.length - 1, viewIndex + delta))]
    if (next) setPage(next[0])
  }

  function remember() {
    history = [...history, { book: bookIndex, page }]
  }

  function switchBook(index: number) {
    if (index === bookIndex) return
    remember()
    bookIndex = index
  }

  async function jumpTo(section: string) {
    const order = [bookIndex, ...books.map((_, i) => i).filter((i) => i !== bookIndex)]
    const marker = `data-section="${section}"`
    const book = order.find((i) => books[i].pages.some((p) => p.html.includes(marker)))
    if (book === undefined) return
    const target = books[book].pages.findIndex((p) => p.html.includes(marker))
    if (book !== bookIndex || viewOfPage(views, target) !== viewIndex) {
      remember()
      bookIndex = book
      setPage(target)
    }
    await tick()
    setTimeout(() => {
      const el = stage?.querySelector<HTMLElement>(`[data-section="${section}"]`)
      if (!el) return
      el.classList.remove('flash')
      void el.offsetWidth
      el.classList.add('flash')
    }, 180)
  }

  function goToPage(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const target = Math.max(1, Math.min(pages.length, Math.round(Number(input.value)) || 1)) - 1
    input.value = String(target + 1)
    if (viewOfPage(views, target) === viewIndex) return
    remember()
    setPage(target)
    root.focus()
  }

  const hasEntries = $derived(books.some((b) => b.pages.some((p) => p.html.includes('data-section='))))

  function goToEntry(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const n = Math.round(Number(input.value))
    input.value = ''
    root.focus()
    if (n > 0) jumpTo(String(n))
  }

  function back() {
    const previous = history.at(-1)
    if (previous === undefined) return
    history = history.slice(0, -1)
    bookIndex = previous.book
    places[previous.book] = previous.page
  }

  function close() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    onclose()
  }

  function onKey(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement) {
      if (e.key === 'Escape') root.focus()
      return
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') go(1)
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1)
    else if (e.key === 'Home') setPage(0)
    else if (e.key === 'End') setPage(pages.length - 1)
    else if (e.key === 'Backspace') back()
    else if (e.key === 'Escape') close()
    else return
    e.preventDefault()
  }

  function onStageClick(e: MouseEvent) {
    if (!stage.contains(e.target as Node)) return
    const keyword = (e.target as HTMLElement).closest<HTMLElement>('.sb-keyword-sheet li[data-keyword]')
    if (keyword) {
      toggleKeyword(keyword.dataset.keyword!)
      return
    }
    const ref = (e.target as HTMLElement).closest<HTMLElement>('[data-ref]')
    if (ref) {
      jumpTo(ref.dataset.ref!)
      return
    }
    const x = e.clientX / winW
    if (x < 0.3) go(-1)
    else if (x > 0.7) go(1)
  }

  function onPointerDown(e: PointerEvent) {
    if (!stage.contains(e.target as Node)) return
    if (e.pointerType !== 'mouse') swipeX = e.clientX
  }

  function onPointerUp(e: PointerEvent) {
    if (swipeX === null) return
    const dx = e.clientX - swipeX
    swipeX = null
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
  }

  onMount(() => {
    root.focus()
    root.requestFullscreen?.().catch(() => {})
  })
</script>

<svelte:window bind:innerWidth={winW} bind:innerHeight={winH} />

<div
  class="reader"
  bind:this={root}
  tabindex="-1"
  role="dialog"
  aria-label="Reader"
  onkeydown={onKey}
  onclick={onStageClick}
  onpointerdown={onPointerDown}
  onpointerup={onPointerUp}
>
  <div class="stage" bind:this={stage}>
    {#key `${bookIndex}:${viewIndex}`}
      <div class="view" style="zoom:{zoom}; --page-w:{pagePx.w}px; --page-h:{pagePx.h}px" in:fade={{ duration: 160 }}>
        {#if placeholder === 'before'}<div class="none"></div>{/if}
        {#each view as index (index)}
          {@html pageMarkup(pages[index], index, { ...opts, colors: books[bookIndex].colors })}
        {/each}
        {#if placeholder === 'after'}<div class="none"></div>{/if}
        {#if view.length > 1}<div class="gutter"></div>{/if}
      </div>
    {/key}
  </div>
  <div class="controls">
    {#if books.length > 1}
      <div class="books">
        {#each books as b, i (i)}
          <button class:on={i === bookIndex} onclick={() => switchBook(i)}>{b.name}</button>
        {/each}
      </div>
    {/if}
    <button onclick={() => go(-1)} disabled={viewIndex === 0} aria-label="Previous page">&larr;</button>
    <label class="where">
      Page
      <input
        type="number"
        min="1"
        max={pages.length}
        value={(view[0] ?? 0) + 1}
        onchange={goToPage}
        onfocus={(e) => e.currentTarget.select()}
        aria-label="Go to page"
        title={view.length > 1 ? `Showing pages ${label}` : undefined}
      />
      of {pages.length}
    </label>
    <button onclick={() => go(1)} disabled={viewIndex >= views.length - 1} aria-label="Next page">&rarr;</button>
    {#if hasEntries}
      <label class="where">
        Entry
        <input type="number" min="1" placeholder="#" onchange={goToEntry} aria-label="Go to entry" />
      </label>
    {/if}
    {#if history.length}
      {@const last = history.at(-1)!}
      <button onclick={back}>Back to {last.book === bookIndex ? '' : `${books[last.book].name}, `}page {last.page + 1}</button>
    {/if}
    {#if hasSheet && got.length}
      <button onclick={clearKeywords} title="Clear crossed-off keywords">Clear keywords ({got.length})</button>
    {/if}
    <button onclick={close}>Close</button>
  </div>
</div>

<style>
  .reader {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    flex-direction: column;
    background: var(--table);
    outline: none;
  }
  .stage {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    touch-action: pan-y;
    user-select: none;
  }
  .view { position: relative; display: flex; }
  .view :global(.sb-page) { box-shadow: 0 6px 30px rgba(0, 0, 0, 0.6); }
  .view :global(.ref[data-ref]) { cursor: pointer; text-decoration: underline dotted; }
  .view :global(.sb-keyword-sheet li[data-keyword]) { cursor: pointer; }
  .view :global(.sb-section.flash) { animation: flash 1.4s ease-out; }
  @keyframes flash {
    from { box-shadow: 0 0 0 3mm rgba(240, 190, 80, 0.55); }
    to { box-shadow: 0 0 0 3mm rgba(240, 190, 80, 0); }
  }
  .none { width: var(--page-w); height: var(--page-h); flex: none; }
  .gutter {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 8mm;
    transform: translateX(-50%);
    background: linear-gradient(to right, transparent, rgba(0, 0, 0, 0.22) 50%, transparent);
    pointer-events: none;
  }
  .controls {
    height: 52px;
    display: flex;
    align-items: center;
    gap: 10px;
    justify-content: center;
    padding: 0 16px;
    background: var(--band);
    color: #fff;
  }
  .controls button { min-width: 44px; height: 36px; background: transparent; border-color: var(--band-line); }
  .controls button:hover:not(:disabled) { background: rgb(255 255 255 / 0.16); border-color: #fff; }
  .controls :focus-visible { outline-color: #fff; }
  .books { display: flex; gap: 4px; margin-right: 8px; }
  .controls .books button.on { background: var(--band-on); border-color: var(--band-on); color: var(--band-on-text); font-weight: 600; }
  .where { display: flex; align-items: center; gap: 6px; margin: 0; color: #fff; font-size: 14px; }
  .where input { color: var(--text); width: 4.5em; text-align: center; padding: 5px 4px; }
</style>
