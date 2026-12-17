<script lang="ts">
  import { tick } from 'svelte'
  import { answer, ask } from '../ask.svelte'

  let dialog: HTMLDialogElement
  let input = $state<HTMLInputElement>()
  let text = $state('')
  let checked = $state(false)
  let otherResult = $state('')
  let otherRunning = $state(false)

  const confirming = $derived(ask.current?.kind === 'confirm' ? ask.current.question : null)
  const typing = $derived(ask.current?.kind === 'text' ? ask.current.question : null)
  const ready = $derived(typing ? !!text.trim() : !confirming?.checkbox || checked)

  $effect(() => {
    const asked = ask.current
    if (!asked) {
      if (dialog.open) dialog.close()
      return
    }
    text = asked.kind === 'text' ? asked.question.value : ''
    checked = false
    otherResult = ''
    if (!dialog.open) dialog.showModal()
    tick().then(() => input?.select())
  })

  function submit(e: SubmitEvent) {
    e.preventDefault()
    if (ready) answer(text)
  }

  async function runOther(run: () => Promise<string>) {
    const asked = ask.current
    otherRunning = true
    const result = await run()
    otherRunning = false
    if (ask.current === asked) otherResult = result
  }

  function cancelIfClosed() {
    if (!dialog.open) answer(null)
  }
</script>

<svelte:window onpopstate={() => answer(null)} />

<dialog bind:this={dialog} aria-labelledby="ask-title" onclose={cancelIfClosed}>
  {#if ask.current}
    <form onsubmit={submit}>
      <h1 id="ask-title">{ask.current.question.title}</h1>
      {#if confirming}
        {#if confirming.text}<p>{confirming.text}</p>{/if}
        {#if confirming.items}
          <ul>
            {#each confirming.items as item (item)}<li>{item}</li>{/each}
          </ul>
        {/if}
        {#if confirming.permanent || confirming.note}
          <p>{#if confirming.permanent}<strong>This can't be undone.</strong>{/if} {confirming.note}</p>
        {/if}
        {#if confirming.checkbox}
          <label class="check agree">
            <input type="checkbox" bind:checked />
            {confirming.checkbox}
          </label>
        {/if}
        {#if otherResult}<p role="status">{otherResult}</p>{/if}
      {:else if typing}
        <label for="ask-text">{typing.label}</label>
        <input id="ask-text" type="text" autocomplete="off" bind:this={input} bind:value={text} />
      {/if}
      <div class="actions">
        <button type="button" onclick={() => answer(null)}>Cancel</button>
        {#if confirming?.other}
          {@const { label, run } = confirming.other}
          <button type="button" disabled={otherRunning} onclick={() => runOther(run)}>{label}</button>
        {/if}
        <button type="submit" class={confirming ? 'destructive' : 'primary'} disabled={!ready}>{ask.current.question.confirmLabel}</button>
      </div>
    </form>
  {/if}
</dialog>

<style>
  dialog { width: min(480px, 92vw); }
  h1 { overflow-wrap: anywhere; }
  ul { padding-left: 20px; margin: 10px 0; }
</style>
