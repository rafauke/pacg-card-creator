<script lang="ts">
  import { app, pickCards, setEdition } from '../state.svelte'
  import { setAdventure, tester } from '../checkTester.svelte'
  import { OTHER_LEVEL, setOverview } from '../overview'
  import { plural } from '../plural'
  import { listTraits, traitKey } from '../traits'

  const TOP_TRAITS = 12

  let dialog: HTMLDialogElement
  let shown = $state(false)
  let allTraits = $state(false)

  const cards = $derived(app.project.cards)
  const copies = $derived(cards.reduce((n, c) => n + Math.max(1, c.count), 0))
  const overview = $derived(shown ? setOverview(cards, tester.adventure, setEdition()) : null)
  const traits = $derived(shown ? listTraits([], cards).sort((a, b) => b.cards - a.cards) : [])

  const levelName = (level: string) => (level === OTHER_LEVEL ? 'other levels' : `level ${level}`)
  const levelHead = (level: string) => (level === OTHER_LEVEL ? OTHER_LEVEL : `Level ${level}`)

  export function open() {
    shown = true
    allTraits = false
    dialog.showModal()
  }

  function pick(label: string, ids: string[]) {
    pickCards(label, ids)
    dialog.close()
  }

  function pickTrait(name: string) {
    pick(`${name} trait`, cards.filter((c) => c.traits.some((t) => traitKey(t) === traitKey(name))).map((c) => c.id))
  }
</script>

{#snippet count(label: string, ids: string[])}
  {#if ids.length}
    <button class="number" title="Show: {label}" onclick={() => pick(label, ids)}>{ids.length}</button>
  {:else}
    <span class="zero">-</span>
  {/if}
{/snippet}

<dialog bind:this={dialog} aria-labelledby="overview-title" onclose={() => (shown = false)} onclick={(e) => e.target === dialog && dialog.close()}>
  <h1 id="overview-title">Overview of "{app.project.name}"</h1>
  <div class="body">
    {#if overview && cards.length}
      <p class="hint">{plural(cards.length, 'card')}, {copies} with copies. Counts are without copies. Click a number to see its cards in the list.</p>

      <section>
        <h2>Cards</h2>
        <table>
          <thead>
            <tr><th>Type</th>{#each overview.levels as level (level)}<th class="num">{levelHead(level)}</th>{/each}<th class="num">All</th></tr>
          </thead>
          {#each overview.groups as group (group.label)}
            <tbody>
              <tr><th class="group" colspan={overview.levels.length + 2}>{group.label}</th></tr>
              {#each group.rows as row (row.id)}
                <tr>
                  <td>{row.label}</td>
                  {#each row.byLevel as ids, i (i)}<td class="num">{@render count(`${row.label}, ${levelName(overview.levels[i])}`, ids)}</td>{/each}
                  <td class="num">{@render count(row.label, row.ids)}</td>
                </tr>
              {/each}
            </tbody>
          {/each}
        </table>
      </section>

      <section>
        <h2>Checks</h2>
        {#if overview.skills.length}
          <table>
            <thead><tr><th>Skill</th><th class="num">To defeat</th><th class="num">To acquire</th></tr></thead>
            <tbody>
              {#each overview.skills as skill (skill.name)}
                <tr>
                  <td>{skill.name}</td>
                  <td class="num">{@render count(`${skill.name} to defeat`, skill.defeat)}</td>
                  <td class="num">{@render count(`${skill.name} to acquire`, skill.acquire)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
          {#if overview.unusedSkills.length}<p class="hint">No check asks for these common skills or skills of your characters: {overview.unusedSkills.join(', ')}.</p>{/if}
        {:else}
          <p class="hint">No checks yet.</p>
        {/if}
        <p class="hint">Only the Check field counts, not checks written in powers or on locations.</p>
      </section>

      {#if overview.difficulties.length || overview.unreadable.length}
        <section>
          <h2>Difficulty</h2>
          {#if overview.usesAdventure}
            <label class="adventure">Adventure number (#)
              <input type="number" min="0" value={tester.adventure} oninput={(e) => setAdventure(e.currentTarget.valueAsNumber || 0)} />
            </label>
          {/if}
          {#if overview.difficulties.length}
            <table>
              <thead><tr><th>Type</th>{#each overview.difficultyLevels as level (level)}<th class="num">{levelHead(level)}</th>{/each}</tr></thead>
              <tbody>
                {#each overview.difficulties as row (row.label)}
                  <tr>
                    <td>{row.label}</td>
                    {#each row.byLevel as range, i (i)}
                      {@const where = `${row.label}, ${levelName(overview.difficultyLevels[i])}`}
                      <td class="num">
                        {#if range}
                          <button class="number" title="Show: {where}, difficulty {range.min}" onclick={() => pick(`${where}, difficulty ${range.min}`, range.minIds)}>{range.min}</button>
                          {#if range.max !== range.min}
                            to <button class="number" title="Show: {where}, difficulty {range.max}" onclick={() => pick(`${where}, difficulty ${range.max}`, range.maxIds)}>{range.max}</button>
                            <div class="average">avg {range.average.toFixed(1)}</div>
                          {/if}
                        {:else}
                          <span class="zero">-</span>
                        {/if}
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
          {#if overview.unreadable.length}
            <p class="hint">Cards with a check that has no readable difficulty: {@render count('No readable difficulty', overview.unreadable)}</p>
          {/if}
        </section>
      {/if}

      {#if traits.length}
        <section>
          <h2>Traits</h2>
          <div class="traits">
            {#each allTraits ? traits : traits.slice(0, TOP_TRAITS) as t (traitKey(t.name))}
              <button title="Show: {t.name} trait" onclick={() => pickTrait(t.name)}>{t.name} <span class="average">{t.cards}</span></button>
            {/each}
          </div>
          {#if traits.length > TOP_TRAITS}
            <button class="more" onclick={() => (allTraits = !allTraits)}>{allTraits ? 'Show fewer' : `Show all ${traits.length}`}</button>
          {/if}
        </section>
      {/if}
    {:else}
      <p class="hint">No cards yet.</p>
    {/if}
  </div>
  <div class="actions">
    <button class="primary" onclick={() => dialog.close()}>Close</button>
  </div>
</dialog>

<style>
  dialog { width: min(760px, 94vw); max-height: 88vh; flex-direction: column; }
  dialog[open] { display: flex; }
  .body { overflow: auto; min-height: 0; padding-right: 6px; }
  .body > .hint:first-child { margin-top: 0; }
  section { margin-top: 18px; }
  h2 { margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th { text-align: left; font-weight: 500; font-size: 13px; color: var(--muted); padding: 3px 8px; }
  td { padding: 2px 8px; border-top: 1px solid var(--line); vertical-align: top; }
  .group { padding-top: 10px; font-weight: 600; color: var(--text); }
  .num { text-align: right; white-space: nowrap; }
  .number { padding: 0 5px; border-color: transparent; background: none; color: var(--accent); font-weight: 600; }
  .zero { padding: 0 6px; color: var(--muted); }
  .average { color: var(--muted); font-size: 12px; }
  .adventure { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .adventure input { width: 64px; }
  .traits { display: flex; flex-wrap: wrap; gap: 6px; }
  .more { margin-top: 8px; padding: 0; border: none; background: none; color: var(--accent); font-weight: 600; }
  .more:hover:not(:disabled) { background: none; text-decoration: underline; }
</style>
