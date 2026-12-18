<script lang="ts">
  import { app, pickCards, pickLanguage, setEdition } from '../state.svelte'
  import { plural } from '../plural'
  import { checkTranslation, setWords } from '../translationCheck'
  import TranslationDialog from './TranslationDialog.svelte'

  const CARD_ROWS = [
    { key: 'missing', label: 'Text not translated' },
    { key: 'changed', label: 'English changed since' },
    { key: 'numbers', label: 'Numbers differ from English' },
  ] as const
  const WORD_ROWS = [
    { key: 'traits', label: 'Traits' },
    { key: 'skills', label: 'Skills, proficiencies, special traits' },
    { key: 'frame', label: 'Printed on the frame and character sheets' },
  ] as const

  let dialog: HTMLDialogElement
  let wordsDialog: TranslationDialog
  let shown = $state(false)

  const words = $derived(shown ? setWords(app.project.cards, setEdition()) : null)
  const languages = $derived(words ? Object.entries(app.project.translations).map(([name, t]) => ({ name, check: checkTranslation(app.project.cards, words, t) })) : [])
  const wordRows = $derived(setEdition() === '2e' ? WORD_ROWS : WORD_ROWS.map((r) => (r.key === 'frame' ? { ...r, label: 'Printed on the frame' } : r)))

  export function open() {
    shown = true
    dialog.showModal()
  }

  function showCards(language: string, label: string, ids: string[]) {
    pickLanguage(language)
    pickCards(`${language}: ${label.toLowerCase()}`, ids)
    dialog.close()
  }

  function showWords(language: string) {
    pickLanguage(language)
    dialog.close()
    wordsDialog.open(true)
  }
</script>

<dialog bind:this={dialog} aria-labelledby="check-title" onclose={() => (shown = false)} onclick={(e) => e.target === dialog && dialog.close()}>
  <h1 id="check-title">Check translations</h1>
  <div class="body">
    <p class="hint">What's left in each language for {plural(app.project.cards.length, 'card')}. Click a number to see and fix it. What's missing prints in English.</p>
    <table>
      <thead>
        <tr><th></th>{#each languages as { name } (name)}<th class="num">{name}</th>{/each}</tr>
      </thead>
      <tbody>
        <tr><th class="group" colspan={languages.length + 1}>Cards</th></tr>
        {#each CARD_ROWS as { key, label } (key)}
          <tr>
            <td>{label}</td>
            {#each languages as { name, check } (name)}
              <td class="num">
                {#if check[key].length}<button class="number" title="Show these cards in {name}" onclick={() => showCards(name, label, check[key])}>{check[key].length}</button>{:else}<span class="zero">-</span>{/if}
              </td>
            {/each}
          </tr>
        {/each}
        <tr><th class="group" colspan={languages.length + 1}>Words without a translation</th></tr>
        {#each wordRows as { key, label } (key)}
          <tr>
            <td>{label}</td>
            {#each languages as { name, check } (name)}
              <td class="num">
                {#if check.words[key].length}<button class="number" title="Translate: {check.words[key].join(', ')}" onclick={() => showWords(name)}>{check.words[key].length}</button>{:else}<span class="zero">-</span>{/if}
              </td>
            {/each}
          </tr>
        {/each}
        <tr class="result">
          <td>Ready to print</td>
          {#each languages as { name, check } (name)}<td class="num" class:ready={check.ready}>{check.ready ? 'Yes' : 'Not yet'}</td>{/each}
        </tr>
      </tbody>
    </table>
    <p class="hint">Numbers that differ are only a hint, they can be fine. If a word is the same in both languages, type it in to mark it as done.</p>
  </div>
  <div class="actions">
    <button class="primary" onclick={() => dialog.close()}>Close</button>
  </div>
</dialog>

<TranslationDialog bind:this={wordsDialog} />

<style>
  dialog { width: min(680px, 94vw); max-height: 88vh; flex-direction: column; }
  dialog[open] { display: flex; }
  .body { overflow: auto; min-height: 0; padding-right: 6px; }
  .body > .hint:first-child { margin-top: 0; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th { text-align: left; font-weight: 600; padding: 3px 8px; }
  td { padding: 4px 8px; border-top: 1px solid var(--line); }
  .group { padding-top: 12px; }
  .num { text-align: right; white-space: nowrap; }
  .number { padding: 0 5px; border-color: transparent; background: none; color: var(--accent); font-weight: 600; }
  .zero { padding: 0 6px; color: var(--muted); }
  .result td { padding-top: 10px; border-top-width: 2px; font-weight: 600; }
  .ready { color: var(--accent); }
</style>
