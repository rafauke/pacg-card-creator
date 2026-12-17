<script lang="ts">
  import type { Card } from '../types'
  import { parseChecks } from '../render/checks'
  import { diceKeys, formatChance, gradeChance, needsSeveralChecks, parseDice, resolveDifficulty, successChance, totalChance } from '../checkOdds'
  import { saveTester, setAdventure, tester } from '../checkTester.svelte'

  let { card }: { card: Card } = $props()

  let typedDifficulties = $state<Record<string, number | null>>({})

  const checks = $derived(parseChecks(card.check).filter((c) => c.difficulty || c.skills.join().toLowerCase() !== 'none'))
  const usesAdventure = $derived(checks.some((c) => c.difficulty.includes('#')))
  const rows = $derived.by(() => {
    const keys = diceKeys(checks)
    return checks.map((check, i) => {
      const key = keys[i]
      const difficultyKey = `${card.id} ${key}`
      const printed = resolveDifficulty(check.difficulty, tester.adventure || 0)
      const difficulty = printed ?? typedDifficulties[difficultyKey] ?? null
      const text = tester.dice[key] ?? ''
      const roll = parseDice(text)
      return {
        check,
        key,
        difficultyKey,
        printed,
        name: check.skills.join(' or ') || 'Check',
        unreadable: !!text.trim() && !roll,
        chance: roll && difficulty !== null ? successChance(roll, difficulty) : null,
      }
    })
  })
  const total = $derived(totalChance(checks, rows.map((r) => r.chance)))

  function setDice(key: string, text: string) {
    if (text.trim()) tester.dice[key] = text
    else delete tester.dice[key]
    saveTester()
  }
</script>

{#snippet odds(chance: number | null)}
  {@const grade = chance === null ? null : gradeChance(chance)}
  <td class="meter" title={grade?.label}>
    <div class="bar"><div class="fill {grade?.id}" style:width="{(chance ?? 0) * 100}%"></div></div>
  </td>
  <td class="chance" title={grade?.label}>{chance === null ? '-' : formatChance(chance)}</td>
{/snippet}

{#if rows.length}
  <details bind:open={() => tester.open, (open) => { tester.open = open; saveTester() }}>
    <summary>Test the odds{#if !tester.open && total !== null}: {formatChance(total)}{/if}</summary>
    {#if usesAdventure}
      <label class="adventure">Adventure number (#)
        <input type="number" min="0" value={tester.adventure} oninput={(e) => setAdventure(e.currentTarget.valueAsNumber || 0)} />
      </label>
    {/if}
    <table>
      <thead><tr><th>Check</th><th>Your dice</th><th class="chance" colspan="2">Chance</th></tr></thead>
      <tbody>
        {#each rows as row (row.key)}
          <tr>
            <td>
              {#if row.check.connector}<span class="connector">{row.check.connector.toLowerCase()}</span>{/if}
              {row.name}
              {#if row.printed !== null}
                <strong>{row.printed}</strong>
              {:else}
                <input class="difficulty" type="number" min="0" aria-label="{row.name} difficulty" placeholder="?" bind:value={typedDifficulties[row.difficultyKey]} />
              {/if}
            </td>
            <td>
              <input aria-label="Dice for {row.name}" aria-invalid={row.unreadable} placeholder="e.g. 1d10+1d8+3" value={tester.dice[row.key] ?? ''} oninput={(e) => setDice(row.key, e.currentTarget.value)} />
              {#if row.unreadable}<div class="warn">Use dice and bonuses, like 1d10+1d8+3.</div>{/if}
            </td>
            {@render odds(row.chance)}
          </tr>
        {/each}
      </tbody>
      {#if rows.length > 1}
        <tfoot><tr><td colspan="2">{needsSeveralChecks(checks) ? 'Total chance of success' : 'Best of these'}</td>{@render odds(total)}</tr></tfoot>
      {/if}
    </table>
    <div class="hint">Powers on the card aren't counted. Dice are remembered per skill and aren't saved with the set.</div>
  </details>
{/if}

<style>
  details { margin-top: 8px; padding: 8px 10px; border: 1px solid var(--line); background: var(--inset); }
  summary { cursor: pointer; font-size: 13px; }
  details[open] summary { margin-bottom: 8px; }
  .adventure { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .adventure input { width: 64px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-weight: 500; font-size: 13px; color: var(--muted); padding: 0 10px 4px 0; }
  td { padding: 4px 10px 4px 0; }
  tbody td:nth-child(2) { width: 38%; }
  .meter { width: 22%; }
  .chance { width: 1%; padding-right: 0; white-space: nowrap; text-align: right; font-variant-numeric: tabular-nums; }
  td.chance { font-size: 18px; font-weight: 600; }
  .bar { height: 6px; border-radius: 3px; background: var(--panel-2); overflow: hidden; }
  .fill { height: 100%; }
  .high { background: var(--odds-high); }
  .moderate { background: var(--odds-moderate); }
  .low { background: var(--odds-low); }
  .very-low { background: var(--odds-very-low); }
  .bar:has(.impossible) { background: var(--odds-impossible); }
  tfoot td { border-top: 1px solid var(--line); }
  .connector { color: var(--muted); }
  .difficulty { width: 64px; margin-left: 4px; }
</style>
