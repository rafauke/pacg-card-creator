<script lang="ts" module>
  import type { Edition } from '../cardTypes'

  export interface MenuItem {
    label: string
    note?: string
    danger?: boolean
    run: () => unknown
  }

  export interface MenuChoice {
    id: string
    label: string
    note?: string
    edition?: Edition
  }
</script>

<script lang="ts">
  import { tick } from 'svelte'
  import EditionBadge from './EditionBadge.svelte'

  let {
    label,
    name = label,
    groups,
    choices = [],
    value = '',
    onpick,
    arrow = true,
  }: {
    label: string
    name?: string
    groups: MenuItem[][]
    choices?: MenuChoice[]
    value?: string
    onpick?: (id: string) => unknown
    arrow?: boolean
  } = $props()

  const edition = $derived(choices.find((c) => c.id === value)?.edition)

  let open = $state(false)
  let button: HTMLButtonElement
  let list = $state<HTMLElement>()

  const options = () => [...(list?.querySelectorAll<HTMLButtonElement>('button') ?? [])]

  async function show() {
    open = true
    await tick()
    const start = list?.querySelector<HTMLButtonElement>('[aria-checked="true"]') ?? options()[0]
    start?.focus()
    start?.scrollIntoView({ block: 'nearest' })
  }

  function close() {
    open = false
    button.focus()
  }

  function act(run: () => unknown) {
    close()
    run()
  }

  function keys(e: KeyboardEvent) {
    if (e.key === 'Tab') {
      open = false
      return
    }
    const items = options()
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    const typed = e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey
    if (e.key === 'Escape') close()
    else if (e.key === 'ArrowDown') items[(at + 1) % items.length]?.focus()
    else if (e.key === 'ArrowUp') items[(at - 1 + items.length) % items.length]?.focus()
    else if (e.key === 'Home') items[0]?.focus()
    else if (e.key === 'End') items[items.length - 1]?.focus()
    else if (typed) [...items.slice(at + 1), ...items.slice(0, at + 1)].find((b) => (b.dataset.label ?? b.innerText).toLowerCase().startsWith(e.key.toLowerCase()))?.focus()
    else return
    e.preventDefault()
  }
</script>

<div class="menu-button">
  <button
    bind:this={button}
    class="opener"
    class:open
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={name}
    onclick={() => (open ? close() : show())}
    onkeydown={(e) => {
      if (e.key !== 'ArrowDown' || open) return
      e.preventDefault()
      show()
    }}
  >
    {#if edition}<EditionBadge {edition} />{/if}<span class="text">{label}</span>{#if arrow}<span class="arrow" aria-hidden="true"></span>{/if}
  </button>
  {#if open}
    <div class="backdrop" role="presentation" onclick={() => (open = false)} oncontextmenu={(e) => { e.preventDefault(); open = false }}></div>
    <div class="menu-list" role="menu" aria-label={name} tabindex="-1" bind:this={list} onkeydown={keys}>
      {#if choices.length}
        <div class="choices">
          {#each choices as c (c.id)}
            <button role="menuitemradio" aria-checked={c.id === value} data-label={c.label} onclick={() => act(() => onpick?.(c.id))}>
              <span class="choice">{#if c.edition}<EditionBadge edition={c.edition} />{/if}{c.label}</span>{#if c.note}<span class="note">{c.note}</span>{/if}
            </button>
          {/each}
        </div>
      {/if}
      {#each groups as items, g (g)}
        {#if g || choices.length}<hr />{/if}
        {#each items as item (item.label)}
          <button role="menuitem" class:danger={item.danger} onclick={() => act(item.run)}>
            <span>{item.label}</span>{#if item.note}<span class="note">{item.note}</span>{/if}
          </button>
        {/each}
      {/each}
    </div>
  {/if}
</div>

<style>
  .menu-button { position: relative; }
  .opener { --badge-line: rgb(255 255 255 / 0.45); --badge-text: currentColor; display: flex; align-items: center; gap: 8px; max-width: 360px; }
  .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .arrow { flex: none; width: 7px; height: 7px; margin-top: -4px; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
  .backdrop { position: fixed; inset: 0; z-index: 40; }
  .menu-list { position: absolute; z-index: 41; top: calc(100% + 4px); left: 0; min-width: 220px; max-width: 92vw; padding: 4px; display: flex; flex-direction: column; background: var(--panel); border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
  .choices { display: flex; flex-direction: column; max-height: 50vh; overflow-y: auto; }
  .menu-list button { flex: none; display: flex; justify-content: space-between; align-items: baseline; gap: 24px; padding: 5px 10px; text-align: left; white-space: nowrap; }
  .choice { display: flex; align-items: center; gap: 8px; }
  .note { color: var(--muted); font-size: 12px; font-weight: 400; }
  hr { width: 100%; margin: 4px 0; border: 0; border-top: 1px solid var(--line); }
</style>
