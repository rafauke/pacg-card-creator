<script lang="ts">
  import { REF_NOUN } from '../suggest/match'
  import { SUGGEST_LIST_ID, closeSuggestions, followText, optionId, pickSuggestion, suggest } from '../suggest/box.svelte'

  const WIDTH = 320
  const HEIGHT = 240
  const GAP = 4

  const box = $derived(suggest.box)
  const place = $derived.by(() => {
    if (!box) return ''
    const left = Math.max(GAP, Math.min(box.at.left, window.innerWidth - WIDTH - GAP))
    const fitsBelow = box.at.bottom + GAP + HEIGHT <= window.innerHeight || box.at.top < window.innerHeight / 2
    return fitsBelow ? `left:${left}px; top:${box.at.bottom + GAP}px` : `left:${left}px; bottom:${window.innerHeight - box.at.top + GAP}px`
  })

  function onScroll(e: Event) {
    if (!(e.target instanceof Element && e.target.id === SUGGEST_LIST_ID)) followText()
  }
</script>

<svelte:window onresize={followText} onscrollcapture={onScroll} />

{#if box}
  <div class="list" id={SUGGEST_LIST_ID} role="listbox" tabindex="-1" aria-label="Suggestions" style="{place}; width:{WIDTH}px; max-height:{HEIGHT}px" onmousedown={(e) => e.preventDefault()}>
    {#each box.shown as item, i (item.insert)}
      <div class="option" class:active={i === box.active} id={optionId(i)} role="option" tabindex="-1" aria-selected={i === box.active} onclick={() => pickSuggestion(i)} onkeydown={() => {}}>
        <span class="name">{item.label}</span>
        <span class="note">{item.note}</span>
      </div>
    {:else}
      <div class="none">{box.empty || `No ${REF_NOUN[box.kind]} matches "${box.query}"`}</div>
    {/each}
    {#if box.total > box.shown.length}
      <div class="none">{box.total - box.shown.length} more, keep typing</div>
    {/if}
  </div>
{/if}

<style>
  .list { position: fixed; z-index: 60; overflow-y: auto; background: var(--panel); border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
  .option { display: flex; gap: 10px; align-items: baseline; padding: 5px 10px; font-size: 14px; cursor: pointer; }
  .option:hover, .option.active { background: var(--tint); }
  .name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .note { flex: none; color: var(--muted); font-size: 12px; }
  .none { padding: 6px 10px; color: var(--muted); font-size: 13px; }
</style>
