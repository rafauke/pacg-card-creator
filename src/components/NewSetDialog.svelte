<script lang="ts">
  import { tick } from 'svelte'
  import type { Edition } from '../cardTypes'
  import { createSet } from '../state.svelte'
  import { templatesOf } from '../templates'

  let dialog: HTMLDialogElement
  let nameInput = $state<HTMLInputElement>()
  let name = $state('New set')
  let edition = $state<Edition>('2e')
  let template = $state('pacg2e')

  const choices = $derived(templatesOf(edition))

  export async function open() {
    name = 'New set'
    edition = '2e'
    template = templatesOf('2e')[0].id
    dialog.showModal()
    await tick()
    nameInput?.select()
  }

  function pickEdition(value: Edition) {
    edition = value
    template = templatesOf(value)[0].id
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    if (!name.trim()) return
    dialog.close()
    await createSet(name.trim(), edition, template)
  }
</script>

<dialog bind:this={dialog} aria-labelledby="new-set-title">
  <form onsubmit={submit}>
    <h1 id="new-set-title">New set</h1>
    <label for="new-set-name">Name</label>
    <input id="new-set-name" autocomplete="off" bind:this={nameInput} bind:value={name} />
    <fieldset>
      <legend>Edition</legend>
      <label class="choice"><input type="radio" name="edition" checked={edition === '2e'} onchange={() => pickEdition('2e')} /> <span><strong>Second edition</strong><small>Core Set, Curse of the Crimson Throne and later.</small></span></label>
      <label class="choice"><input type="radio" name="edition" checked={edition === '1e'} onchange={() => pickEdition('1e')} /> <span><strong>First edition</strong><small>Rise of the Runelords to Mummy's Mask. Can't be changed later.</small></span></label>
    </fieldset>
    <fieldset>
      <legend>Card template</legend>
      {#each choices as t (t.id)}
        <label class="choice"><input type="radio" name="template" checked={template === t.id} onchange={() => (template = t.id)} /> <span><strong>{t.name}</strong><small>{t.note}</small></span></label>
      {/each}
      {#if choices.length > 1}<p class="hint">You can switch templates anytime in Set settings.</p>{/if}
    </fieldset>
    <div class="actions">
      <button type="button" onclick={() => dialog.close()}>Cancel</button>
      <button type="submit" class="primary" disabled={!name.trim()}>Create</button>
    </div>
  </form>
</dialog>

<style>
  dialog { width: min(520px, 92vw); }
  fieldset { border: none; padding: 0; margin: 14px 0 0; }
  legend { font-weight: 600; margin-bottom: 6px; }
  .choice { display: flex; gap: 8px; align-items: flex-start; margin: 6px 0; font-weight: normal; }
  .choice input { width: auto; margin-top: 3px; }
  .choice span { display: flex; flex-direction: column; }
  small, .hint { opacity: 0.75; }
  .hint { margin: 8px 0 0; font-size: 0.9em; }
  .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
</style>
