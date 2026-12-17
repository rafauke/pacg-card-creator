<script lang="ts">
  import { app, editionOfSet, importFromSet, loadOtherSet, setEdition } from '../state.svelte'
  import { EDITION_NAMES } from '../edition'
  import { cardColor, getTypeDef } from '../cardTypes'
  import type { Project } from '../types'

  let { open = $bindable(false) }: { open: boolean } = $props()

  let dialog: HTMLDialogElement
  let sourceId = $state('')
  let source = $state<Project | null>(null)
  let picked = $state<Set<string>>(new Set())
  let filter = $state('')
  let loading = $state(false)

  const others = $derived(app.sets.filter((m) => m.id !== app.setId && editionOfSet(m) === setEdition()))
  const editionName = $derived(EDITION_NAMES[setEdition()])
  const visible = $derived(
    (source?.cards ?? []).filter((c) => {
      const q = filter.trim().toLowerCase()
      return !q || c.name.toLowerCase().includes(q) || c.type.toLowerCase().includes(q) || c.traits.some((t) => t.toLowerCase().includes(q))
    }),
  )
  const allVisiblePicked = $derived(visible.length > 0 && visible.every((c) => picked.has(c.id)))

  $effect(() => {
    if (open && !dialog.open) {
      dialog.showModal()
      if (!others.some((m) => m.id === sourceId)) pickSource(others[0]?.id ?? '')
    } else if (!open && dialog.open) dialog.close()
  })

  async function pickSource(id: string) {
    sourceId = id
    picked = new Set()
    filter = ''
    source = null
    if (!id) return
    loading = true
    source = await loadOtherSet(id)
    loading = false
  }

  function toggle(id: string) {
    const next = new Set(picked)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    picked = next
  }

  function toggleVisible() {
    const next = new Set(picked)
    for (const c of visible) {
      if (allVisiblePicked) next.delete(c.id)
      else next.add(c.id)
    }
    picked = next
  }

  function doImport() {
    if (!source) return
    importFromSet(source, [...picked])
    picked = new Set()
    open = false
  }
</script>

<dialog bind:this={dialog} aria-labelledby="import-title" onclose={() => (open = false)}>
  <h1 id="import-title">Copy cards into "{app.project.name}"</h1>
  {#if !others.length}
    <p class="hint">No other {editionName} sets yet. Make or open one first, e.g. a "Vault" set to copy cards from.</p>
  {:else}
    <div class="field">
      <label for="import-source">From set</label>
      <select id="import-source" value={sourceId} onchange={(e) => pickSource(e.currentTarget.value)}>
        {#each others as s (s.id)}
          <option value={s.id}>{s.name} ({s.cards})</option>
        {/each}
      </select>
    </div>
    <div class="row filter">
      <input placeholder="Filter by name, type, trait" bind:value={filter} />
      <button onclick={toggleVisible} disabled={!visible.length}>{allVisiblePicked ? 'None' : 'All'}</button>
    </div>
    <ul>
      {#if loading}
        <li class="hint">Loading...</li>
      {:else if source && !source.cards.length}
        <li class="hint">This set has no cards.</li>
      {/if}
      {#each visible as c (c.id)}
        <li>
          <label class="check">
            <input type="checkbox" checked={picked.has(c.id)} onchange={() => toggle(c.id)} />
            <span class="chip" style:background={cardColor(c)}></span>
            <span class="name">{c.name}</span>
            <span class="meta">{getTypeDef(c.type).label}{c.level ? ` ${c.level}` : ''}{c.count > 1 ? ` x${c.count}` : ''}</span>
          </label>
        </li>
      {/each}
    </ul>
    <p class="hint">Only {editionName} sets are listed. Cards are copied, not linked. Edits here don't change the other set. Cards that used that set's name and icon take this set's.</p>
  {/if}
  <div class="actions">
    <button onclick={() => (open = false)}>Cancel</button>
    <button class="primary" onclick={doImport} disabled={!picked.size}>Copy {picked.size || ''} card{picked.size === 1 ? '' : 's'}</button>
  </div>
</dialog>

<style>
  dialog {
    width: min(560px, 92vw);
    max-height: 85vh;
    --pad: 16px;
  }
  dialog[open] { display: flex; flex-direction: column; }
  .filter { align-items: center; margin-bottom: 8px; }
  .filter button { flex: none; }
  ul { list-style: none; padding: 0; margin: 0; overflow: auto; height: min(50vh, 420px); border: 1px solid var(--line); }
  li { padding: 4px 8px; }
  li:hover { background: var(--tint); }
  li .check { gap: 8px; cursor: pointer; }
  .chip { width: 10px; height: 10px; flex: none; }
  .name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { color: var(--muted); font-size: 12px; white-space: nowrap; }
</style>
