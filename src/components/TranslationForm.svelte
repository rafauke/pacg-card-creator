<script lang="ts">
  import type { Card } from '../types'
  import { app, setEdition } from '../state.svelte'
  import { firstEditionFrameWordsOn } from '../firstEditionWords'
  import { frameWordsOn, withFrameWord, wordKey as frameKey } from '../frameWords'
  import { cardProgress, cardSlots, cardWords, numberMismatch, oldEnglish, setText, setWord, translatedWord, wordKey, type Slot, type Translation } from '../translation'

  let { card, translation }: { card: Card; translation: Translation } = $props()

  const slots = $derived(cardSlots(card))
  const words = $derived(cardWords(card))
  const frame = $derived(setEdition() === '2e' ? frameWordsOn(card) : firstEditionFrameWordsOn(card))
  const progress = $derived(cardProgress(card, translation))

  const textOf = (slot: Slot) => translation.cards[card.id]?.[slot.key]?.text ?? ''
  const save = (slot: Slot, text: string) => setText(translation, app.project.cards, card, slot.key, text)
</script>

<h2>{card.name} in {app.language}</h2>
<p class="hint">{progress.done} of {progress.total} translated. Empty fields print in English. Level, checks, decks, art and everything else come from the English card.</p>

{#each slots as slot (slot.key)}
  {@const text = textOf(slot)}
  {@const old = oldEnglish(translation, card, slot)}
  {@const numbers = numberMismatch(slot, text)}
  <div class="field">
    <div class="head">
      <label for="tr-{slot.key}">{slot.label}</label>
      {#if !text}<button class="copy" onclick={() => save(slot, slot.english)}>Copy English</button>{/if}
    </div>
    <div class="english">{slot.english}</div>
    {#if slot.rows === 1}
      <input id="tr-{slot.key}" value={text} oninput={(e) => save(slot, e.currentTarget.value)} />
    {:else}
      <textarea id="tr-{slot.key}" rows={slot.rows} value={text} oninput={(e) => save(slot, e.currentTarget.value)}></textarea>
    {/if}
    {#if numbers}<div class="warn">Numbers differ: {numbers.here || 'none'} here, {numbers.english || 'none'} in English.</div>{/if}
    {#if old !== null}
      <div class="warn">The English text changed. It was: <span class="old">{old}</span> <button onclick={() => save(slot, text)}>Still right</button></div>
    {/if}
  </div>
{/each}

{#if words.length}
  <h2>Traits and skills</h2>
  <p class="hint">Translated once for the whole set.</p>
  <div class="pairs">
    {#each words as word (wordKey(word))}
      <label for="tr-word-{wordKey(word)}">{word}</label>
      <input id="tr-word-{wordKey(word)}" value={translatedWord(translation, word)} oninput={(e) => setWord(translation, word, e.currentTarget.value)} />
    {/each}
  </div>
{/if}

{#if frame.length}
  <h2>Printed on the frame</h2>
  <p class="hint">Translated once for the whole set.</p>
  <div class="pairs">
    {#each frame as word (word)}
      <label for="tr-frame-{frameKey(word)}">{word}</label>
      <input id="tr-frame-{frameKey(word)}" value={translation.frame[frameKey(word)] ?? ''} oninput={(e) => (translation.frame = withFrameWord(translation.frame, word, e.currentTarget.value))} />
    {/each}
  </div>
{/if}

<style>
  .head { display: flex; align-items: baseline; justify-content: space-between; }
  .copy { padding: 0; border: none; background: none; color: var(--accent); font-size: 12px; }
  .copy:hover:not(:disabled) { background: none; text-decoration: underline; }
  .english { margin-bottom: 4px; padding: 5px 8px; background: var(--inset); color: var(--muted); font-size: 13px; white-space: pre-wrap; }
  .warn { margin-top: 4px; }
  .old { white-space: pre-wrap; }
  .pairs { display: grid; grid-template-columns: minmax(100px, 1fr) 2fr; gap: 6px 10px; align-items: center; margin: 8px 0 14px; }
  .pairs label { margin: 0; }
</style>
