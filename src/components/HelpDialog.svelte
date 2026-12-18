<script lang="ts">
  import { tick } from 'svelte'
  import { HELP_GROUPS, HELP_TOPICS } from '../help/topics'
  import { help } from '../help/help.svelte'
  import { searchHelp, searchPattern, type HelpResult } from '../help/search'
  import { askReset } from '../askReset'

  const MATCH_HIGHLIGHT = 'help-search'
  const SPACE_ABOVE_MATCH = 80

  let dialog: HTMLDialogElement
  let content = $state<HTMLElement>()
  let searchInput: HTMLInputElement
  let topicList: HTMLElement
  let query = $state('')

  const topic = $derived(HELP_TOPICS.find((t) => t.id === help.topic) ?? HELP_TOPICS[0])
  const searching = $derived(!!query.trim())
  const results = $derived(searchHelp(HELP_TOPICS, query))

  $effect(() => {
    if (help.open && !dialog.open) {
      dialog.showModal()
      searchInput.focus()
    } else if (!help.open && dialog.open) dialog.close()
  })

  $effect(() => {
    void topic
    if (content) content.scrollTop = 0
  })

  $effect(() => {
    void topic
    if (!content || !('highlights' in CSS)) return
    CSS.highlights.set(MATCH_HIGHLIGHT, new Highlight(...matchRanges(content, query)))
    return () => void CSS.highlights.delete(MATCH_HIGHLIGHT)
  })

  function matchRanges(root: HTMLElement, text: string): Range[] {
    const pattern = searchPattern(text)
    if (!pattern) return []
    const ranges: Range[] = []
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (nodes.nextNode()) {
      const node = nodes.currentNode
      for (const found of (node.textContent ?? '').matchAll(pattern)) {
        const range = document.createRange()
        range.setStart(node, found.index)
        range.setEnd(node, found.index + found[0].length)
        ranges.push(range)
      }
    }
    return ranges
  }

  async function openResult(result: HelpResult) {
    help.topic = result.topic.id
    await tick()
    if (!content) return
    const first = matchRanges(content, query)[0]
    if (result.titleMatches || !first) content.scrollTop = 0
    else content.scrollTop += first.getBoundingClientRect().top - content.getBoundingClientRect().top - SPACE_ABOVE_MATCH
  }

  function onSearchKey(e: KeyboardEvent) {
    if (e.key === 'Enter' && results.length) openResult(results[0])
    if (e.key === 'Escape' && query) {
      e.preventDefault()
      clearSearch()
    }
  }

  async function clearSearch() {
    query = ''
    searchInput.focus()
    await tick()
    topicList.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }

  function onClose() {
    help.open = false
    query = ''
  }

  function onContentClick(e: MouseEvent) {
    const target = e.target as HTMLElement
    if (target.closest('[data-action="reset"]')) {
      askReset()
      return
    }
    const link = target.closest<HTMLElement>('[data-topic]')
    if (!link) return
    e.preventDefault()
    help.topic = link.dataset.topic!
  }
</script>

<dialog bind:this={dialog} aria-labelledby="help-title" onclose={onClose} onclick={(e) => e.target === dialog && dialog.close()}>
  <header>
    <h1 id="help-title">Help</h1>
    <div class="actions">
      <a href="/help/{topic.id}/" target="_blank" rel="noopener">Open as page</a>
      <button onclick={() => dialog.close()} aria-label="Close help">Close</button>
    </div>
  </header>
  <div class="body">
    <nav aria-label="Help topics" bind:this={topicList}>
      <div class="search">
        <input type="text" placeholder="Search help" aria-label="Search help" autocomplete="off" bind:this={searchInput} bind:value={query} onkeydown={onSearchKey} />
        {#if query}<button class="clear" onclick={clearSearch} aria-label="Clear search" title="Clear search">&times;</button>{/if}
      </div>
      {#if searching}
        <ul class="results">
          {#each results as r (r.topic.id)}
            <li>
              <button class:on={r.topic.id === topic.id} aria-current={r.topic.id === topic.id ? 'page' : undefined} onclick={() => openResult(r)}>
                {r.topic.title}
                <span class="snippet">{#each r.snippet as part, i (i)}{#if part.match}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}</span>
              </button>
            </li>
          {/each}
        </ul>
        {#if !results.length}<p class="none" role="status">Nothing found for "{query.trim()}".</p>{/if}
      {:else}
        {#each HELP_GROUPS as group (group)}
          <h2>{group}</h2>
          <ul>
            {#each HELP_TOPICS.filter((t) => t.group === group) as t (t.id)}
              <li><button class:on={t.id === topic.id} aria-current={t.id === topic.id ? 'page' : undefined} onclick={() => (help.topic = t.id)}>{t.title}</button></li>
            {/each}
          </ul>
        {/each}
      {/if}
    </nav>
    <article bind:this={content} onclick={onContentClick} role="presentation">
      <h2>{topic.title}</h2>
      {@html topic.html}
    </article>
  </div>
</dialog>

<style>
  dialog {
    width: min(980px, 94vw);
    height: min(720px, 88vh);
    padding: 0;
    flex-direction: column;
  }
  dialog[open] { display: flex; }
  header { display: flex; align-items: center; justify-content: space-between; padding: 7px 10px 7px 16px; background: var(--band); color: #fff; }
  h1 { margin: 0; padding: 0; }
  .actions { display: flex; align-items: center; gap: 14px; }
  .actions a { color: #fff; font-size: 13px; }
  header button { background: transparent; border-color: var(--band-line); }
  header button:hover:not(:disabled) { background: rgb(255 255 255 / 0.16); border-color: #fff; }
  header button:focus-visible { outline-color: #fff; }
  .body { display: grid; grid-template-columns: 230px 1fr; flex: 1; min-height: 0; }
  nav { overflow-y: auto; background: var(--inset); border-right: 1px solid var(--line); padding: 0 0 16px; }
  .search { position: sticky; top: 0; background: var(--inset); padding: 12px 12px 8px; }
  .search input { padding-right: 30px; }
  nav .clear { position: absolute; top: 12px; right: 12px; bottom: 8px; width: 30px; padding: 0; text-align: center; font-size: 18px; line-height: 1; color: var(--muted); }
  nav .clear:hover { background: none; color: var(--text); }
  .snippet { display: block; margin-top: 2px; font-size: 12px; font-weight: 400; line-height: 1.35; color: var(--muted); overflow-wrap: anywhere; }
  .results li { margin-bottom: 4px; }
  mark { background: none; color: var(--accent); font-weight: 700; }
  .none { margin: 8px 16px; color: var(--muted); font-size: 13px; }
  nav h2 { font-size: 14px; margin: 14px 16px 3px; }
  nav ul { list-style: none; margin: 0; padding: 0; }
  nav button {
    display: block;
    width: 100%;
    text-align: left;
    border: none;
    border-left: 3px solid transparent;
    border-radius: 0;
    background: none;
    padding: 5px 13px;
    font-size: 14px;
    color: var(--text);
  }
  nav button:hover { background: var(--tint); }
  nav button.on { border-left-color: var(--accent); background: var(--tint); color: var(--accent); font-weight: 600; }
  article { overflow-y: auto; padding: 14px 24px 28px; line-height: 1.5; font-size: 14px; }
  article > h2 { font-size: 24px; line-height: 1.2; margin: 0 0 10px; }
  article :global(h3) { font-size: 17px; margin: 20px 0 6px; color: var(--accent); }
  article :global(p) { margin: 0 0 10px; }
  article :global(ul), article :global(ol) { margin: 0 0 10px; padding-left: 20px; }
  article :global(li) { margin: 3px 0; }
  article :global(code) { font-size: 12.5px; background: var(--panel-2); padding: 0 4px; }
  article :global(pre) { background: var(--inset); border: 1px solid var(--line); padding: 10px 12px; overflow-x: auto; font-size: 12.5px; line-height: 1.5; margin: 0 0 12px; }
  article :global(pre code) { background: none; border: none; padding: 0; }
  article :global(table) { border-collapse: collapse; margin: 0 0 12px; font-size: 13px; width: 100%; }
  article :global(th), article :global(td) { border: 1px solid var(--line); padding: 4px 8px; text-align: left; vertical-align: top; }
  article :global(th) { background: var(--band); border-color: var(--band); color: #fff; font-weight: 600; }
  article :global(a[data-topic]) { color: var(--accent); cursor: pointer; }
  article :global(figure) { margin: 14px 0; }
  article :global(figure img) { display: block; max-width: 100%; height: auto; border: 1px solid var(--line); }
  article :global(figcaption) { font-size: 12.5px; color: var(--muted); margin-top: 5px; }
  article :global(.anatomy) { display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; }
  article :global(.anatomy-card) { width: min(100%, 320px); padding: 0 30px; flex: none; }
  article :global(.anatomy-frame) { position: relative; }
  article :global(.anatomy-frame img) { width: 100%; border: none; }
  article :global(.leader) { position: absolute; height: 2px; margin-top: -1px; background: #c8102e; box-shadow: 0 0 0 1px rgb(255 255 255 / 0.6); }
  article :global(.leader::after) { content: ''; position: absolute; top: -2px; width: 6px; height: 6px; border-radius: 50%; background: #c8102e; box-shadow: 0 0 0 1px #fff; }
  article :global(.leader.left::after) { right: -3px; }
  article :global(.leader.right::after) { left: -3px; }
  article :global(.callout) { position: absolute; transform: translateY(-50%); width: 24px; height: 24px; border-radius: 50%; background: #c8102e; color: #fff; border: 2px solid #fff; font: 700 12px/20px system-ui, sans-serif; text-align: center; box-shadow: 0 1px 4px rgb(0 0 0 / 0.5); }
  article :global(.callout.left) { left: -28px; }
  article :global(.callout.right) { right: -28px; }
  article :global(.anatomy ol) { flex: 1; min-width: 220px; margin: 0; padding-left: 26px; }
  article :global(.anatomy ol li) { margin: 0 0 6px; }
  article :global(.anatomy figcaption) { flex-basis: 100%; }
  article :global(.tip) { border-left: 3px solid var(--accent); padding: 6px 12px; background: var(--tint); margin: 0 0 12px; }
  @media (max-width: 640px) {
    .body { grid-template-columns: 1fr; grid-template-rows: 160px 1fr; }
    nav { border-right: none; border-bottom: 1px solid var(--line); }
  }
</style>
