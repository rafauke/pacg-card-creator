<script lang="ts">
  import { app, currentTranslation, setEdition } from '../state.svelte'
  import { firstEditionFrameGroups } from '../firstEditionWords'
  import { frameGroups as secondEditionFrameGroups, withFrameWord, wordKey as frameKey } from '../frameWords'
  import { setWord, translatedWord, wordKey } from '../translation'
  import { missingWords, setWords, wordCount, type SetWords } from '../translationCheck'

  let dialog: HTMLDialogElement
  let shown = $state(false)
  let onlyMissing = $state<SetWords | null>(null)

  const translation = $derived(shown ? currentTranslation() : undefined)
  const words = $derived(onlyMissing ?? (translation ? setWords(app.project.cards, setEdition()) : { traits: [], skills: [], frame: [] }))
  const frameGroups = $derived.by(() => {
    const listed = new Set(onlyMissing?.frame.map(frameKey))
    const groups = setEdition() === '2e' ? secondEditionFrameGroups(app.project.cards) : firstEditionFrameGroups(app.project.cards)
    return groups.map(({ group, words }) => ({ group, words: words.filter((w) => !onlyMissing || listed.has(frameKey(w))) })).filter((g) => g.words.length)
  })

  export function open(missing = false) {
    const current = currentTranslation()
    onlyMissing = missing && current ? missingWords(setWords(app.project.cards, setEdition()), current) : null
    shown = true
    dialog.showModal()
  }
</script>

{#snippet wordList(title: string, list: string[])}
  {#if translation && list.length}
    <h2>{title}</h2>
    <div class="words">
      {#each list as word (wordKey(word))}
        <label for="word-{wordKey(word)}">{word}</label>
        <input id="word-{wordKey(word)}" value={translatedWord(translation, word)} oninput={(e) => setWord(translation, word, e.currentTarget.value)} />
      {/each}
    </div>
  {/if}
{/snippet}

<dialog bind:this={dialog} aria-labelledby="translation-title" onclose={() => (shown = false)} onclick={(e) => e.target === dialog && dialog.close()}>
  {#if translation}
    <h1 id="translation-title">Words in {app.language}</h1>
    <div class="body">
      <p class="hint">
        Translated once for the whole set.
        {#if onlyMissing}
          {wordCount(onlyMissing) ? 'Only words without a translation are listed.' : 'Nothing is missing.'}
          <button class="all" onclick={() => (onlyMissing = null)}>Show all words</button>
        {/if}
      </p>
      {@render wordList('Traits', words.traits)}
      {@render wordList('Skills, proficiencies and special traits', words.skills)}
      {#if frameGroups.length}
        <h2>Printed on the frame</h2>
        {#each frameGroups as { group, words } (group)}
          <h3>{group}</h3>
          <div class="words">
            {#each words as word (word)}
              <label for="frame-{frameKey(word)}">{word}</label>
              <input id="frame-{frameKey(word)}" value={translation.frame[frameKey(word)] ?? ''} oninput={(e) => (translation.frame = withFrameWord(translation.frame, word, e.currentTarget.value))} />
            {/each}
          </div>
        {/each}
      {/if}
    </div>
    <div class="actions">
      <button class="primary" onclick={() => dialog.close()}>Close</button>
    </div>
  {/if}
</dialog>

<style>
  dialog { width: min(720px, 94vw); max-height: 88vh; flex-direction: column; }
  dialog[open] { display: flex; }
  .body { overflow: auto; min-height: 0; padding-right: 6px; }
  .all { padding: 0; border: none; background: none; color: var(--accent); font-weight: 600; }
  .all:hover:not(:disabled) { background: none; text-decoration: underline; }
  h2 { margin-top: 18px; }
  h3 { margin: 12px 0 6px; font-size: 14px; }
  .words { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 6px 10px; align-items: center; }
  .words label { margin: 0; }
</style>
