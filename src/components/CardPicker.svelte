<script lang="ts">
  import { tick } from 'svelte'
  import type { Card } from '../types'
  import { cardColor } from '../cardTypes'
  import { matchesFilter } from '../cardFilter'

  let {
    id,
    cards,
    value,
    label,
    placeholder,
    onpick,
  }: { id: string; cards: Card[]; value: string; label: (card: Card) => string; placeholder: string; onpick: (cardId: string) => void } = $props()

  let open = $state(false)
  let query = $state('')
  let active = $state(0)
  let input = $state<HTMLInputElement>()
  let list = $state<HTMLElement>()

  const picked = $derived(cards.find((c) => c.id === value))
  const matches = $derived(open ? cards.filter((c) => matchesFilter(c, query)) : [])

  async function scrollToActive() {
    await tick()
    list?.children[active]?.scrollIntoView({ block: 'nearest' })
  }

  function show() {
    if (open) return
    query = ''
    open = true
    active = Math.max(0, cards.findIndex((c) => c.id === value))
    scrollToActive()
  }

  function search(text: string) {
    query = text
    open = true
    active = 0
    scrollToActive()
  }

  function pick(cardId: string) {
    onpick(cardId)
    open = false
  }

  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      open = false
    } else if (e.key === 'Enter' && open) {
      e.preventDefault()
      if (matches[active]) pick(matches[active].id)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return show()
      if (!matches.length) return
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
      scrollToActive()
    }
  }

  function clear() {
    pick('')
    input?.focus()
    open = false
  }
</script>

<div class="picker">
  <input
    {id}
    bind:this={input}
    role="combobox"
    autocomplete="off"
    aria-expanded={open}
    aria-controls="{id}-list"
    aria-activedescendant={open && matches[active] ? `${id}-${matches[active].id}` : undefined}
    placeholder={open && picked ? label(picked) : placeholder}
    value={open ? query : picked ? label(picked) : ''}
    onfocus={show}
    onclick={show}
    onblur={() => (open = false)}
    oninput={(e) => search(open || !picked ? e.currentTarget.value : ((e as unknown as InputEvent).data ?? ''))}
    onkeydown={keys}
  />
  {#if picked}<button type="button" aria-label="Clear" title="Clear" onclick={clear}>x</button>{/if}
  {#if open}
    <div class="list" id="{id}-list" role="listbox" tabindex="-1" bind:this={list} onmousedown={(e) => e.preventDefault()}>
      {#each matches as c, i (c.id)}
        <div class="option" class:active={i === active} id="{id}-{c.id}" role="option" tabindex="-1" aria-selected={c.id === value} onclick={() => pick(c.id)} onkeydown={keys}>
          <span class="chip" style:background={cardColor(c)}></span>{label(c)}
        </div>
      {:else}
        <div class="none">No cards match</div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .picker { position: relative; display: flex; gap: 6px; }
  .picker input { flex: 1; min-width: 0; }
  .list { position: absolute; z-index: 5; top: calc(100% + 2px); left: 0; right: 0; max-height: 260px; overflow-y: auto; background: var(--panel); border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
  .option { display: flex; gap: 8px; align-items: center; padding: 5px 10px; font-size: 14px; cursor: pointer; }
  .option:hover, .option.active { background: var(--tint); }
  .option[aria-selected='true'] { color: var(--accent); font-weight: 600; }
  .chip { width: 10px; height: 10px; flex: none; }
  .none { padding: 6px 10px; color: var(--muted); font-size: 13px; }
</style>
