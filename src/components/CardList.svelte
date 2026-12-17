<script lang="ts">
  import { app, addCard, deleteCharacter, duplicateCard, duplicateCharacterOf, removeCard, moveCard, moveCardTo, setEdition, sortSetCards } from '../state.svelte'
  import { cardColor, defaultLevel, getTypeDef } from '../cardTypes'
  import { blankCard } from '../cards'
  import { matchesFilter } from '../cardFilter'
  import { KIND_NOUN, linkKind, memberLabel, treeMarks } from '../characterLink'
  import { backPairs } from '../cardBack'
  import { plural } from '../plural'
  import { tick } from 'svelte'
  import { SORT_MODES, type SortMode } from '../order'
  import EditionBadge from './EditionBadge.svelte'
  import ImportCardsDialog from './ImportCardsDialog.svelte'

  let filter = $state('')
  let importOpen = $state(false)
  const pickedIds = $derived(app.picked && new Set(app.picked.ids))
  const cards = $derived(app.project.cards.filter((c) => (!pickedIds || pickedIds.has(c.id)) && matchesFilter(c, filter)))

  $effect(() => {
    if (app.picked) filter = ''
  })

  const pairs = $derived(backPairs(app.project.cards))
  const frontPositions = $derived.by(() => {
    const fronts = new Map<string, number[]>()
    app.project.cards.forEach((c, i) => {
      const back = pairs.get(c.id)
      if (back) fronts.set(back.id, [...(fronts.get(back.id) ?? []), i + 1])
    })
    return fronts
  })
  const marks = $derived(
    treeMarks(cards).map((mark, i) => {
      if (mark) return mark
      if (cards[i - 1] && pairs.get(cards[i - 1].id) === cards[i]) return 'last'
      return cards[i + 1] && pairs.get(cards[i].id) === cards[i + 1] ? 'root' : null
    }),
  )
  const position = $derived(app.project.cards.findIndex((c) => c.id === app.selectedId) + 1)
  const positions = $derived(new Map(app.project.cards.map((c, i) => [c.id, i + 1])))

  function applyPosition(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const n = parseInt(input.value, 10)
    if (app.selectedId && !Number.isNaN(n)) moveCardTo(app.selectedId, n - 1)
    input.value = String(position)
  }

  function applySort(e: Event) {
    const select = e.currentTarget as HTMLSelectElement
    if (select.value) sortSetCards(select.value as SortMode)
    select.value = ''
  }

  let menu = $state<{ id: string; x: number; y: number } | null>(null)
  let menuEl = $state<HTMLElement>()
  const menuCard = $derived(menu ? app.project.cards.find((c) => c.id === menu!.id) : undefined)
  const menuNoun = $derived(menuCard?.character && linkKind(menuCard) ? KIND_NOUN[linkKind(menuCard)!] : '')
  const menuIndex = $derived(menuCard ? app.project.cards.indexOf(menuCard) : -1)

  async function openMenu(e: MouseEvent, id: string) {
    e.preventDefault()
    app.selectedId = id
    menu = { id, x: e.clientX, y: e.clientY }
    await tick()
    if (!menuEl || !menu) return
    const r = menuEl.getBoundingClientRect()
    menu.x = Math.max(4, Math.min(menu.x, window.innerWidth - r.width - 4))
    menu.y = Math.max(4, Math.min(menu.y, window.innerHeight - r.height - 4))
    menuEl.querySelector<HTMLButtonElement>('button')?.focus()
  }

  function act(run: () => void) {
    run()
    menu = null
  }

  function menuKeys(e: KeyboardEvent) {
    if (!menu) return
    if (e.key === 'Escape') {
      menu = null
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = [...(menuEl?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])]
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
  }

  const total = $derived(app.project.cards.reduce((n, c) => n + Math.max(1, c.count), 0))
</script>

<div class="head">
<h2>Cards ({app.project.cards.length}, {total} with copies) <EditionBadge edition={setEdition()} /></h2>
<div class="tools">
  <button class="primary" onclick={() => addCard(blankCard({ level: defaultLevel('weapon', setEdition()) }))}>+ New</button>
  {#if app.selectedId}
    <button onclick={() => duplicateCard(app.selectedId!)}>Duplicate</button>
    <button onclick={() => removeCard(app.selectedId!)}>Delete</button>
  {/if}
  <button onclick={() => (importOpen = true)}>Copy from another set...</button>
</div>
{#if app.selectedId}
  <div class="tools">
    <button onclick={() => moveCardTo(app.selectedId!, 0)} title="Move to top">⤒</button>
    <button onclick={() => moveCard(app.selectedId!, -1)} title="Move up">↑</button>
    <button onclick={() => moveCard(app.selectedId!, 1)} title="Move down">↓</button>
    <button onclick={() => moveCardTo(app.selectedId!, app.project.cards.length - 1)} title="Move to bottom">⤓</button>
    <label class="pos" title="Position in the set; type a number and press Enter">
      #
      <input type="number" min="1" max={app.project.cards.length} value={position} onchange={applyPosition} />
      / {app.project.cards.length}
    </label>
  </div>
{/if}
<select class="sort" onchange={applySort} disabled={app.project.cards.length < 2}>
  <option value="">Sort set...</option>
  {#each SORT_MODES as m (m.id)}
    <option value={m.id}>{m.label}</option>
  {/each}
</select>
<input placeholder="Filter by name, type, trait" bind:value={filter} />
{#if app.picked}
  <div class="picked">
    <span>{app.picked.label}: {plural(cards.length, 'card')}</span>
    <button onclick={() => (app.picked = null)}>Show all</button>
  </div>
{/if}
</div>
<ul>
  {#each cards as c, i (c.id)}
    {@const mark = marks[i]}
    {@const child = mark === 'branch' || mark === 'last'}
    {@const fronts = frontPositions.get(c.id)}
    <li class:child class:last={mark === 'last'} class:root={mark === 'root'}>
      <button class:active={c.id === app.selectedId} onclick={() => (app.selectedId = c.id)} oncontextmenu={(e) => openMenu(e, c.id)}>
        <span class="idx">{positions.get(c.id)}</span>
        <span class="chip" style:background={cardColor(c)}></span>
        <span class="name">{!child ? c.name : fronts ? `Back: ${c.name}` : memberLabel(c)}</span>
        <span class="meta">{child ? '' : fronts ? `Back of ${fronts.join(', ')}` : getTypeDef(c.type).label}{c.level && !child && !fronts ? ` ${c.level}` : ''}{c.count > 1 ? ` x${c.count}` : ''}</span>
      </button>
    </li>
  {/each}
</ul>
<ImportCardsDialog bind:open={importOpen} />

<svelte:window onkeydown={menuKeys} onresize={() => (menu = null)} />
{#if menu && menuCard}
  <div class="backdrop" role="presentation" onclick={() => (menu = null)} oncontextmenu={(e) => { e.preventDefault(); menu = null }}></div>
  <div class="menu" role="menu" tabindex="-1" bind:this={menuEl} style:left="{menu.x}px" style:top="{menu.y}px">
    <div class="menu-title">{menuIndex + 1}. {menuCard.name}</div>
    <button role="menuitem" onclick={() => act(() => duplicateCard(menuCard.id))}>Duplicate</button>
    {#if menuNoun}
      <button role="menuitem" onclick={() => act(() => duplicateCharacterOf(menuCard.character))}>Duplicate {menuNoun}</button>
    {/if}
    <hr />
    <button role="menuitem" disabled={menuIndex === 0} onclick={() => act(() => moveCardTo(menuCard.id, 0))}>Move to top</button>
    <button role="menuitem" disabled={menuIndex === 0} onclick={() => act(() => moveCard(menuCard.id, -1))}>Move up</button>
    <button role="menuitem" disabled={menuIndex === app.project.cards.length - 1} onclick={() => act(() => moveCard(menuCard.id, 1))}>Move down</button>
    <button role="menuitem" disabled={menuIndex === app.project.cards.length - 1} onclick={() => act(() => moveCardTo(menuCard.id, app.project.cards.length - 1))}>Move to bottom</button>
    <hr />
    <button role="menuitem" class="danger" onclick={() => act(() => removeCard(menuCard.id))}>Delete</button>
    {#if menuNoun}
      <button role="menuitem" class="danger" onclick={() => act(() => deleteCharacter(menuCard.character))}>Delete {menuNoun}</button>
    {/if}
  </div>
{/if}

<style>
  .head { position: sticky; top: 0; z-index: 1; margin: 0 -12px; padding: 0 12px 10px; background: var(--panel); border-bottom: 1px solid var(--line); }
  h2 { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .backdrop { position: fixed; inset: 0; z-index: 40; }
  .menu { position: fixed; z-index: 41; min-width: 180px; padding: 4px; display: flex; flex-direction: column; background: var(--panel); border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
  .menu-title { padding: 4px 10px 6px; color: var(--muted); font-size: 12px; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .menu button { text-align: left; background: transparent; border-color: transparent; padding: 5px 10px; }
  .menu button:hover:not(:disabled), .menu button:focus-visible { background: var(--panel-2); border-color: var(--line); outline: none; }
  .menu button:disabled { opacity: 0.4; }
  .menu .danger { color: var(--danger); }
  .menu hr { border: 0; border-top: 1px solid var(--line); margin: 4px 0; width: 100%; }
  .picked { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 8px; padding: 4px 4px 4px 10px; font-size: 13px; background: var(--tint); }
  .picked button { flex: none; }
  .tools { display: flex; gap: 6px; margin-bottom: 8px; flex-wrap: wrap; }
  ul { list-style: none; padding: 0; margin: 10px 0 0; }
  li button {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
    background: transparent;
    border-color: transparent;
    margin-bottom: 2px;
  }
  ul { --tree-x: 36px; --tree-line: var(--line-strong); }
  li { position: relative; }
  li.child button { padding-left: 50px; }
  li.child .idx { position: absolute; left: 8px; }
  li.root::after, li.child::before, li.child::after { content: ''; position: absolute; left: var(--tree-x); pointer-events: none; border: 0 solid var(--tree-line); }
  li.root::after { top: 60%; bottom: -2px; border-left-width: 1px; }
  li.child::before { top: -2px; height: calc(50% + 2px); width: 10px; border-left-width: 1px; border-bottom-width: 1px; }
  li.child:not(.last)::after { top: 50%; bottom: -2px; border-left-width: 1px; }
  li button.active { background: var(--tint); border-color: var(--accent); font-weight: 600; }
  li button.active .meta { font-weight: 400; }
  .pos { display: flex; align-items: center; gap: 4px; color: var(--muted); font-size: 12px; }
  .pos input { width: 56px; }
  .sort { width: 100%; margin-bottom: 8px; }
  .idx { color: var(--muted); font-size: 11px; min-width: 2ch; text-align: right; font-variant-numeric: tabular-nums; }
  .chip { width: 10px; height: 10px; flex: none; }
  .name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { color: var(--muted); font-size: 12px; white-space: nowrap; }
</style>
