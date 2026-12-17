<script lang="ts">
  import { tick } from 'svelte'
  import { moveToIndex } from '../order'
  import { plural } from '../plural'
  import { addTraits, cleanTraitName, suggestTraits, traitKey, type TraitEntry } from '../traits'

  let {
    id,
    value,
    entries,
    onchange,
    onadd,
  }: { id: string; value: string[]; entries: TraitEntry[]; onchange: (traits: string[]) => void; onadd: (traits: string[]) => void } = $props()

  let open = $state(false)
  let query = $state('')
  let active = $state(-1)
  let dragged = $state<number | null>(null)
  let input = $state<HTMLInputElement>()
  let list = $state<HTMLElement>()

  const typed = $derived(cleanTraitName(query))
  const matches = $derived(open ? suggestTraits(entries, query, value) : [])
  const onCard = $derived(value.some((t) => traitKey(t) === traitKey(query)))
  const canAdd = $derived(!!typed && !onCard && !entries.some((t) => traitKey(t.name) === traitKey(query)))
  const options = $derived([...matches.map((t) => t.name), ...(canAdd ? [typed] : [])])

  async function scrollToActive() {
    await tick()
    list?.children[active]?.scrollIntoView({ block: 'nearest' })
  }

  function add(text: string) {
    const next = addTraits(value, text, entries)
    query = ''
    active = -1
    if (next.length === value.length) return
    onadd(next.slice(value.length))
    onchange(next)
  }

  function search(text: string) {
    open = true
    if (/[;,|]/.test(text)) return add(text)
    query = text
    active = cleanTraitName(text) ? 0 : -1
    scrollToActive()
  }

  function paste(e: ClipboardEvent) {
    const text = e.clipboardData?.getData('text') ?? ''
    if (!/[;,|\n]/.test(text)) return
    e.preventDefault()
    add(`${query};${text.replace(/\r?\n/g, ';')}`)
  }

  function remove(i: number) {
    onchange(value.filter((_, j) => j !== i))
    input?.focus()
  }

  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      open = false
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && options[active]) add(options[active])
      else if (typed) add(typed)
    } else if (e.key === 'Backspace' && !query && value.length) {
      e.preventDefault()
      remove(value.length - 1)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        open = true
        return
      }
      if (!options.length) return
      const step = e.key === 'ArrowDown' ? 1 : -1
      active = active < 0 ? (step > 0 ? 0 : options.length - 1) : (active + step + options.length) % options.length
      scrollToActive()
    }
  }

  function dragOver(e: DragEvent, i: number) {
    if (dragged === null) return
    e.preventDefault()
    if (dragged === i) return
    onchange(moveToIndex(value, dragged, i))
    dragged = i
  }
</script>

<div class="picker">
  <div class="box">
    {#each value as trait, i (i)}
      <span
        class="pill"
        class:dragged={dragged === i}
        role="group"
        aria-label={trait}
        title={entries.find((t) => traitKey(t.name) === traitKey(trait))?.note || undefined}
        draggable="true"
        ondragstart={(e) => {
          dragged = i
          e.dataTransfer?.setData('text/plain', trait)
        }}
        ondragover={(e) => dragOver(e, i)}
        ondrop={(e) => e.preventDefault()}
        ondragend={() => (dragged = null)}
      >
        {trait}<button type="button" aria-label="Remove {trait}" onclick={() => remove(i)}>x</button>
      </span>
    {/each}
    <input
      {id}
      bind:this={input}
      role="combobox"
      autocomplete="off"
      aria-expanded={open}
      aria-controls="{id}-list"
      aria-activedescendant={open && options[active] ? `${id}-option-${active}` : undefined}
      placeholder={value.length ? 'Add a trait' : 'Search or add a trait'}
      value={query}
      onfocus={() => (open = true)}
      onclick={() => (open = true)}
      onblur={() => (open = false)}
      oninput={(e) => {
        search(e.currentTarget.value)
        e.currentTarget.value = query
      }}
      onpaste={paste}
      onkeydown={keys}
    />
  </div>
  {#if open}
    <div class="list" id="{id}-list" role="listbox" tabindex="-1" bind:this={list} onmousedown={(e) => e.preventDefault()}>
      {#each matches as t, i (traitKey(t.name))}
        <div class="option" class:active={i === active} id="{id}-option-{i}" role="option" tabindex="-1" aria-selected={i === active} onclick={() => add(t.name)} onkeydown={keys}>
          <span class="name">{t.name}</span>
          <span class="note">{t.note}</span>
          <span class="count">{plural(t.cards, 'card')}</span>
        </div>
      {/each}
      {#if canAdd}
        <div class="option" class:active={active === matches.length} id="{id}-option-{matches.length}" role="option" tabindex="-1" aria-selected={active === matches.length} onclick={() => add(typed)} onkeydown={keys}>
          <span class="name">Add "{typed}"</span>
        </div>
      {:else if !matches.length}
        <div class="none">{typed && onCard ? `"${typed}" is already on this card` : 'Type to add a trait'}</div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .picker { position: relative; }
  .box { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: var(--bg); border: 1px solid var(--line-strong); border-radius: 2px; }
  .box:focus-within { outline: 2px solid var(--accent); outline-offset: 1px; }
  .box input { flex: 1; width: auto; min-width: 120px; padding: 2px 4px; border: none; outline: none; background: transparent; }
  .pill { display: inline-flex; align-items: center; padding-left: 8px; background: var(--tint); border: 1px solid var(--line-strong); border-radius: 2px; cursor: grab; }
  .pill.dragged { opacity: 0.5; }
  .pill button { padding: 1px 7px; border: none; background: none; color: var(--muted); }
  .pill button:hover { color: var(--danger); }
  .list { position: absolute; z-index: 5; top: calc(100% + 2px); left: 0; right: 0; max-height: 260px; overflow-y: auto; background: var(--panel); border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
  .option { display: flex; gap: 10px; align-items: baseline; padding: 5px 10px; font-size: 14px; cursor: pointer; }
  .option:hover, .option.active { background: var(--tint); }
  .name { flex: none; }
  .note { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font-size: 13px; }
  .count { flex: none; color: var(--muted); font-size: 12px; }
  .none { padding: 6px 10px; color: var(--muted); font-size: 13px; }
</style>
