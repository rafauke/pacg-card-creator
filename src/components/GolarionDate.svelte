<script lang="ts">
  import { golarionDate, golarionDayMonth, golarionWeekday, holidaysOn, holidayWikiUrl, upcomingHolidays, type Holiday } from '../golarion'

  const UPCOMING_COUNT = 6
  const PANEL_WIDTH = 340
  const EDGE = 8

  let today = $state(new Date())
  let opener: HTMLButtonElement
  let top = $state(0)
  let left = $state(0)

  const holidays = $derived(holidaysOn(today))
  const upcoming = $derived(upcomingHolidays(today, UPCOMING_COUNT))

  $effect(() => {
    const timer = setInterval(() => (today = new Date()), 60_000)
    return () => clearInterval(timer)
  })

  function place(e: ToggleEvent) {
    if (e.newState !== 'open') return
    today = new Date()
    const box = opener.getBoundingClientRect()
    const width = Math.min(PANEL_WIDTH, window.innerWidth - 2 * EDGE)
    top = box.bottom + 6
    left = Math.min(Math.max(EDGE, box.right - width), window.innerWidth - width - EDGE)
  }
</script>

{#snippet holidayItem(h: Holiday)}
  {@const url = holidayWikiUrl(h)}
  <li>
    {#if url}<a href={url} target="_blank" rel="noopener noreferrer">{h.name}</a>{:else}{h.name}{/if}
    {#if h.who}<span class="who">{h.who}</span>{/if}
  </li>
{/snippet}

<button
  bind:this={opener}
  class="golarion-date"
  popovertarget="golarion-holidays"
  aria-label="Golarion calendar: {golarionDate(today)}{holidays.length ? `, ${holidays.length} holiday${holidays.length > 1 ? 's' : ''} today` : ''}"
  title="Golarion holidays"
>{golarionDate(today)}{#if holidays.length}<span class="holiday">{' · '}{holidays[0].name}{#if holidays.length > 1}&nbsp;+{holidays.length - 1}{/if}</span>{/if}</button>

<div id="golarion-holidays" popover="auto" class="panel" style:top="{top}px" style:left="{left}px" ontoggle={place}>
  <p class="today">{golarionDate(today)} <span class="real">({today.toLocaleDateString()})</span></p>
  <h3>Today</h3>
  {#if holidays.length}
    <ul>{#each holidays as h (h)}{@render holidayItem(h)}{/each}</ul>
  {:else}
    <p class="none">No holidays today.</p>
  {/if}
  <h3>Coming up</h3>
  {#each upcoming as day (day.date.getTime())}
    <p class="day">{golarionWeekday(day.date)}, {golarionDayMonth(day.date)} <span class="real">({day.date.toLocaleDateString()})</span></p>
    <ul>{#each day.holidays as h (h)}{@render holidayItem(h)}{/each}</ul>
  {/each}
  <p class="source">From <a href="https://pathfinderwiki.com/wiki/Holidays_and_festivals" target="_blank" rel="noopener noreferrer">PathfinderWiki</a></p>
</div>

<style>
  .golarion-date {
    align-self: center;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    padding: 2px 4px;
    font-size: 13px;
    color: inherit;
    white-space: nowrap;
    background: none;
    border-color: transparent;
    opacity: 0.85;
  }
  .golarion-date:hover:not(:disabled) { background: rgb(255 255 255 / 0.1); border-color: transparent; opacity: 1; }
  .holiday { color: #ffd34d; }
  .panel {
    position: fixed;
    inset: auto;
    margin: 0;
    width: min(340px, calc(100vw - 16px));
    max-height: min(70vh, 520px);
    overflow-y: auto;
    padding: 12px 14px;
    color: var(--text);
    background: var(--panel);
    border: 1px solid var(--line-strong);
    box-shadow: var(--shadow);
    font-size: 14px;
    line-height: 1.4;
  }
  h3 { margin: 10px 0 4px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--accent); }
  p { margin: 0; }
  .today { font-weight: 600; }
  .day { margin-top: 6px; font-weight: 600; }
  .real, .who, .none, .source { color: var(--muted); font-weight: normal; }
  .who { margin-left: 6px; font-size: 12px; }
  ul { margin: 2px 0 0; padding-left: 18px; }
  .source { margin-top: 12px; font-size: 12px; }
  a { color: var(--accent); }
</style>
