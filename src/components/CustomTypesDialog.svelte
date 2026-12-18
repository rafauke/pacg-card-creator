<script lang="ts">
  import { CUSTOM_LAYOUTS, getTypeDef, type CustomLayout } from '../cardTypes'
  import { addCustomType, app, copyCustomTypes, deleteCustomType, loadOtherSet, renameCustomType, setStatus } from '../state.svelte'
  import type { CustomType } from '../cardTypes'
  import { templateFor } from '../templates'
  import { plural } from '../plural'

  let dialog: HTMLDialogElement
  let label = $state('')
  let color = $state('#7a5c9e')
  let layout = $state<CustomLayout>('support')
  let fromSet = $state('')
  let offered = $state<CustomType[]>([])
  let picked = $state<string[]>([])

  const LAYOUT_NOTES: Record<CustomLayout, string> = {
    boon: 'Like an item: check to acquire, powers, traits.',
    bane: 'Like a monster: check to defeat, powers, traits.',
    support: 'Art and powers, like a cohort. For traders, mythic paths, stances.',
    tracker: 'Sideways: art, a line of text and a list to check off. For a bazaar or a fleet.',
  }

  const types = $derived(app.project.settings.customTypes ?? [])
  const used = (id: string) => app.project.cards.filter((c) => getTypeDef(c.type).id === id).length
  const drawsOwnTypes = $derived(templateFor(app.project.settings.template).ownTypes)

  const otherSets = $derived(app.sets.filter((s) => s.id !== app.setId))

  export function open() {
    label = ''
    fromSet = ''
    offered = []
    dialog.showModal()
  }

  async function pickSet(id: string) {
    fromSet = id
    const project = id ? await loadOtherSet(id) : null
    if (fromSet !== id) return
    const here = new Set(types.map((t) => t.id))
    offered = (project?.settings.customTypes ?? []).filter((t) => !here.has(t.id))
    picked = offered.map((t) => t.id)
  }

  function copy() {
    const { copied, skipped } = copyCustomTypes(offered.filter((t) => picked.includes(t.id)))
    setStatus([copied.length ? `Copied ${copied.join(', ')}` : '', skipped.length ? `Skipped ${skipped.join(', ')}: a type with that name is already here` : ''].filter(Boolean).join('. '))
    fromSet = ''
    offered = []
  }

  function add(e: SubmitEvent) {
    e.preventDefault()
    const id = addCustomType(label, color, layout)
    if (!id) return setStatus(`"${label.trim()}" is already a card type`)
    label = ''
  }

  function rename(field: HTMLInputElement, id: string, from: string) {
    if (renameCustomType(id, field.value)) return
    setStatus(field.value.trim() ? `"${field.value.trim()}" is already a card type` : 'A type needs a name')
    field.value = from
  }

  function remove(id: string) {
    if (!deleteCustomType(id)) setStatus(`Still used by ${plural(used(id), 'card')}. Change their type first.`)
  }
</script>

<dialog bind:this={dialog} aria-labelledby="custom-types-title" onclick={(e) => e.target === dialog && dialog.close()}>
  <h1 id="custom-types-title">Card types in "{app.project.name}"</h1>
  {#if !drawsOwnTypes}<p class="warn">This set uses the PACG 2e frames, which can't draw these. Pick Open 2e in Set settings.</p>{/if}
  {#if types.length}
    <table>
      <tbody>
        {#each types as t (t.id)}
          <tr>
            <td><input type="color" aria-label="{t.label} color" bind:value={t.color} /></td>
            <td><input aria-label="{t.label} name" value={t.label} onchange={(e) => rename(e.currentTarget, t.id, t.label)} /></td>
            <td>
              <select aria-label="{t.label} layout" bind:value={t.layout}>
                {#each CUSTOM_LAYOUTS as l (l)}<option value={l}>{l}</option>{/each}
              </select>
            </td>
            <td class="count">{plural(used(t.id), 'card')}</td>
            <td><button type="button" aria-label="Delete {t.label}" onclick={() => remove(t.id)}>x</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p>None yet. A type has a name, a color and one of the layouts below.</p>
  {/if}
  <form onsubmit={add}>
    <h2>Add a type</h2>
    <div class="row">
      <input type="color" aria-label="Color" bind:value={color} />
      <input aria-label="Name" placeholder="e.g. Trader" bind:value={label} />
      <select aria-label="Layout" bind:value={layout}>
        {#each CUSTOM_LAYOUTS as l (l)}<option value={l}>{l}</option>{/each}
      </select>
      <button type="submit" class="primary" disabled={!label.trim()}>Add</button>
    </div>
    <p class="hint">{LAYOUT_NOTES[layout]}</p>
  </form>
  {#if otherSets.length}
    <h2>Copy types from another set</h2>
    <select aria-label="Set to copy types from" value={fromSet} onchange={(e) => pickSet(e.currentTarget.value)}>
      <option value="">Pick a set...</option>
      {#each otherSets as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
    </select>
    {#if fromSet}
      {#if offered.length}
        <div class="offered">
          {#each offered as t (t.id)}
            <label class="check"><input type="checkbox" value={t.id} bind:group={picked} /> <span class="swatch" style:background={t.color}></span> {t.label} <small>{t.layout}</small></label>
          {/each}
        </div>
        <button type="button" disabled={!picked.length} onclick={copy}>Copy {picked.length} type{picked.length === 1 ? '' : 's'}</button>
      {:else}
        <p class="hint">That set has no types that aren't here already.</p>
      {/if}
    {/if}
  {/if}
  <div class="actions"><button type="button" onclick={() => dialog.close()}>Close</button></div>
</dialog>

<style>
  dialog { width: min(560px, 92vw); }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 3px 4px; }
  td:first-child, .row input[type='color'] { width: 44px; }
  .count { white-space: nowrap; opacity: 0.7; font-size: 13px; }
  .row { display: flex; gap: 6px; align-items: center; }
  .row input[type='color'] { flex: 0 0 44px; padding: 0; }
  .row select { width: auto; }
  h2 { font-size: 15px; margin: 16px 0 6px; }
  .warn { color: var(--warn, #b45309); }
  .hint { opacity: 0.75; font-size: 13px; margin: 6px 0 0; }
  .actions { display: flex; justify-content: flex-end; margin-top: 14px; }
  .offered { display: flex; flex-direction: column; gap: 4px; margin: 8px 0; }
  .check { display: flex; align-items: center; gap: 6px; font-weight: normal; }
  .check input { width: auto; }
  .swatch { width: 12px; height: 12px; border-radius: 2px; display: inline-block; }
</style>
