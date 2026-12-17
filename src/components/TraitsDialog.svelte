<script lang="ts">
  import { tick } from 'svelte'
  import { app, currentTranslation, deleteTrait, rememberTraits, renameTrait, setTraitNote } from '../state.svelte'
  import { plural } from '../plural'
  import { cleanTraitName, listTraits, traitKey } from '../traits'
  import { setWord, translatedWord, wordKey } from '../translation'

  let dialog: HTMLDialogElement
  let rows = $state<HTMLElement>()
  let query = $state('')

  const entries = $derived(listTraits(app.project.traits, app.project.cards))
  const translation = $derived(currentTranslation())
  const translated = (name: string) => (translation ? translatedWord(translation, name) : '')
  const done = $derived(entries.filter((t) => translated(t.name).trim()).length)
  const visible = $derived(entries.filter((t) => [t.name, t.note, translated(t.name)].some((text) => text.toLowerCase().includes(query.trim().toLowerCase()))))
  const canAdd = $derived(!!cleanTraitName(query) && !entries.some((t) => traitKey(t.name) === traitKey(query)))

  export function open() {
    query = ''
    dialog.showModal()
  }

  async function add() {
    if (!canAdd) return
    const name = cleanTraitName(query)
    rememberTraits(name)
    query = ''
    await tick()
    rows?.querySelector<HTMLTextAreaElement>(`[data-trait="${CSS.escape(traitKey(name))}"] textarea`)?.focus()
  }

  async function rename(field: HTMLInputElement, name: string) {
    if (cleanTraitName(field.value) === name) field.value = name
    else if (!(await renameTrait(name, field.value))) field.value = name
  }
</script>

<dialog bind:this={dialog} aria-labelledby="traits-title" onclick={(e) => e.target === dialog && dialog.close()}>
  <h1 id="traits-title">Traits in "{app.project.name}"{translation ? `: ${app.language}` : ''}</h1>
  <form class="row add" onsubmit={(e) => { e.preventDefault(); if (!translation) add() }}>
    {#if translation}
      <input aria-label="Find a trait" placeholder="Find a trait" autocomplete="off" bind:value={query} />
    {:else}
      <input aria-label="Find or add a trait" placeholder="Find or add a trait" autocomplete="off" bind:value={query} />
      <button class="primary" disabled={!canAdd}>Add</button>
    {/if}
  </form>
  <div class="rows" bind:this={rows}>
    {#each visible as t (traitKey(t.name))}
      {#if translation}
        <div class="trait translated">
          <label for="trait-{traitKey(t.name)}">{t.name}</label>
          <input id="trait-{traitKey(t.name)}" placeholder="Not translated" value={translated(t.name)} oninput={(e) => setWord(translation, t.name, e.currentTarget.value)} />
          <span class="count">{plural(t.cards, 'card')}</span>
        </div>
      {:else}
        <div class="trait" data-trait={traitKey(t.name)}>
          <input aria-label="Trait name" value={t.name} onchange={(e) => rename(e.currentTarget, t.name)} />
          <textarea aria-label="Note for {t.name}" rows="2" placeholder="When to use it, what it means" value={t.note} oninput={(e) => setTraitNote(t.name, e.currentTarget.value)}></textarea>
          <span class="count">{plural(t.cards, 'card')}</span>
          <button type="button" aria-label="Delete {t.name}" title="Delete" onclick={() => deleteTrait(t.name)}>x</button>
        </div>
      {/if}
    {:else}
      <p class="hint">{entries.length ? 'No traits match.' : 'No traits yet.'}</p>
    {/each}
  </div>
  {#if translation}
    <p class="hint">{done} of {entries.length} translated. Empty ones print in English. Switch to English in the bar at the top to add, rename or delete traits.</p>
  {:else}
    <p class="hint">Notes are only for you and never print. Renaming a trait changes it on every card, but not in card text like "add the Fire trait".</p>
  {/if}
  <div class="actions">
    <button class="primary" onclick={() => dialog.close()}>Close</button>
  </div>
</dialog>

<style>
  dialog { width: min(720px, 92vw); max-height: 85vh; flex-direction: column; }
  dialog[open] { display: flex; }
  .add { margin-bottom: 10px; }
  .add button { flex: none; }
  .rows { overflow-y: auto; min-height: 0; height: min(55vh, 480px); border: 1px solid var(--line); padding: 0 8px; }
  .trait { display: grid; grid-template-columns: 170px 1fr 62px auto; gap: 8px; align-items: start; padding: 8px 0; border-bottom: 1px solid var(--line); }
  .trait.translated { grid-template-columns: 170px 1fr 62px; align-items: center; }
  .translated label { margin: 0; }
  .translated .count { padding: 0; }
  .trait:last-child { border-bottom: none; }
  textarea { font: inherit; }
  .count { padding-top: 5px; color: var(--muted); font-size: 12px; text-align: right; white-space: nowrap; }
</style>
