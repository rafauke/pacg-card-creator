<script lang="ts">
  import type { Card } from '../types'
  import { setBottomLine } from '../bottomLine'
  import { backSideFor, backSideType, isBackSide } from '../edition'
  import { STORY_FIELDS } from '../storyCard'
  import { addLibraryImages, app, deleteCharacter, duplicateCharacterOf, rememberTraits, setEdition, setStatus } from '../state.svelte'
  import { allCardTypes, CATEGORY_LABELS, cardKind, defaultCheckLabel, getTypeDef, isInEdition, isKnownType, levelForNewType, typeKinds, type CardCategory } from '../cardTypes'
  import { blankCard, newId } from '../cards'
  import { KIND_NOUN, groupMembers, joinCharacter, linkGroups, linkKind, memberLabel, setLinkedField, unlinkedNamesakes } from '../characterLink'
  import { DECK_SIZES, DECK_TYPES, locationSections, deckTotals } from '../location'
  import { CHARACTER_DECK_TYPES } from '../character'
  import { characterBalance } from '../characterBalance'
  import { backCandidates, backPairs, canHaveBack, frontsOf, isShuffled } from '../cardBack'
  import { WILDCARD_SLOTS } from '../wildcard'
  import { ROSTER_SIZE } from '../roster'
  import TraitPicker from './TraitPicker.svelte'
  import { listTraits } from '../traits'
  import { SPECIAL_TRAITS, specialTraitColor } from '../specialTrait'
  import CardPicker from './CardPicker.svelte'
  import CheckTester from './CheckTester.svelte'
  import { cardTextSuggestions } from '../storybook/state.svelte'
  import { suggestRefs } from '../suggest/box.svelte'

  const edition = $derived(setEdition())
  const REF_HINT = $derived(edition === '1e' ? '' : ', [[ = journal entry, {{ = keyword')

  const PROXY_TYPES = ['henchman-proxy', 'villain-proxy']
  const ROSTER_INDEXES = Array.from({ length: ROSTER_SIZE }, (_, i) => i)

  let { card }: { card: Card } = $props()

  const setTraits = $derived(listTraits(app.project.traits, app.project.cards))
  const typeId = $derived(getTypeDef(card.type).id)
  const CATEGORIES: CardCategory[] = ['boon', 'bane', 'support', 'other']
  const offeredTypes = $derived(allCardTypes().filter((t) => !t.custom && isInEdition(t.id, edition)))
  const ownTypes = $derived(allCardTypes().filter((t) => t.custom))
  const customLayout = $derived(getTypeDef(card.type).custom)
  const backSide = $derived(backSideType(card.type, edition))
  const twoSided = $derived(backSide !== null || isBackSide(card.type))
  const isToken = $derived(typeId === 'token' || typeId === 'token-back')
  const noArt = $derived(typeId === 'wildcard' || typeId === 'bane-roster' || (edition === '1e' && typeId === 'character-role'))
  const unprintedFlavor = $derived(edition === '1e' && (typeId === 'character-front' || typeId === 'character-skills'))
  const storyFields = $derived(STORY_FIELDS[typeId])
  const deckColumns = $derived(edition === '1e' ? DECK_SIZES.slice(0, 1) : DECK_SIZES)
  const kinds = $derived(typeKinds(card.type))
  const imageNames = $derived(Object.keys(app.project.images).sort())

  const kind = $derived(linkKind(card))
  const linkable = $derived(kind !== null)
  const noun = $derived(kind ? KIND_NOUN[kind] : '')
  const groups = $derived(kind ? linkGroups(app.project.cards).filter((g) => g.kind === kind) : [])
  const namesakes = $derived(linkable && !card.character ? unlinkedNamesakes(app.project.cards, card) : [])
  const group = $derived(groups.find((g) => g.id === card.character))

  function changeType(type: string) {
    if (!card.character) card.level = levelForNewType(card.level, card.type, type, edition)
    card.type = type
  }

  function pickCharacter(value: string) {
    if (value === 'new') card.character = newId()
    else joinCharacter(app.project.cards, card, value)
  }

  function linkNamesakes() {
    const id = newId()
    for (const c of [card, ...namesakes]) c.character = id
  }

  const members = $derived(group ? groupMembers(app.project.cards, group.id) : [])
  const balance = $derived(kind === 'character' ? characterBalance(members, edition) : [])
  const offBalance = $derived(balance.flatMap((b) => b.checks).filter((c) => !c.ok).length)
  const memberTypes = $derived(new Set(members.map((c) => getTypeDef(c.type).id)))
  const linkCandidates = $derived(card.character ? app.project.cards.filter((c) => !c.character && linkKind(c) === kind) : [])

  const fronts = $derived(frontsOf(app.project.cards, card))
  const backId = $derived(backPairs(app.project.cards).get(card.id)?.id ?? '')
  const backOptions = $derived(canHaveBack(card) ? backCandidates(app.project.cards, card) : [])

  function candidateLabel(c: Card): string {
    return `${app.project.cards.indexOf(c) + 1}. ${c.name} (${getTypeDef(c.type).label}${c.roleName.trim() ? `: ${c.roleName.trim()}` : ''})`
  }

  function linkExisting(id: string) {
    const other = app.project.cards.find((c) => c.id === id)
    if (!other) return
    joinCharacter(app.project.cards, other, card.character)
    setStatus(`Linked card ${app.project.cards.indexOf(other) + 1} to ${card.name}`)
  }

  const ADDED_NOUN: Record<string, string> = {
    'character-front': 'a front',
    'character-skills': 'a skills',
    'character-role': 'a role',
    token: 'a token',
    'token-back': 'a token back',
    'character-role-alt-front': 'an alt front',
    'character-role-alt': 'an alt role',
  }

  function sharedLook(cards: Card[]): Partial<Card> {
    const withTraits = cards.find((c) => c.traits.length)
    const withArt = cards.find((c) => c.image)
    return {
      traits: [...(withTraits?.traits ?? [])],
      ...(withArt && { image: withArt.image, imageScale: withArt.imageScale, imageX: withArt.imageX, imageY: withArt.imageY, imageRotation: withArt.imageRotation }),
    }
  }

  function addLinked(type: string) {
    const last = Math.max(...members.map((c) => app.project.cards.indexOf(c)))
    const skills = members.find((c) => getTypeDef(c.type).id === 'character-skills')
    const seed = type === 'character-role' ? (skills ? { handSize: skills.handSize, proficiencies: skills.proficiencies, powers: skills.powers } : {}) : edition === '1e' ? sharedLook(members) : {}
    const sameType = members.find((c) => getTypeDef(c.type).id === type)
    const level = kind === 'character' ? card.level : (sameType?.level ?? '0')
    const added = blankCard({ type, name: card.name, level, character: card.character, ...seed })
    app.project.cards.splice(last + 1, 0, added)
    app.selectedId = added.id
    setStatus(`Added ${ADDED_NOUN[type]} card for ${card.name} as card ${last + 2}${'powers' in seed ? ', starting from the skills card' : ''}`)
  }

  function addBackSide() {
    const back = backSideFor($state.snapshot(card))
    app.project.cards.splice(app.project.cards.indexOf(card) + 1, 0, back)
    card.back = back.id
    app.selectedId = back.id
    setStatus(`Added the back side of ${card.name}`)
  }

  async function uploadImage(files: FileList | null, field: 'image' | 'setIcon') {
    const f = files?.[0]
    if (!f) return
    const [name] = await addLibraryImages([f])
    card[field] = name
  }

  let artDragDepth = $state(0)

  function isArtDrag(e: DragEvent) {
    const types = e.dataTransfer?.types ?? []
    return types.includes('Files') || types.includes('text/uri-list')
  }

  function artDragEnter(e: DragEvent) {
    if (!isArtDrag(e)) return
    e.preventDefault()
    artDragDepth++
  }

  function artDragOver(e: DragEvent) {
    if (!isArtDrag(e)) return
    e.preventDefault()
    e.dataTransfer!.dropEffect = 'copy'
  }

  function artDragLeave() {
    artDragDepth = Math.max(0, artDragDepth - 1)
  }

  async function artDrop(e: DragEvent) {
    if (!isArtDrag(e)) return
    e.preventDefault()
    artDragDepth = 0
    const images = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('image/'))
    if (images.length) {
      const [name] = await addLibraryImages([images[0]])
      card.image = name
      return
    }
    if (e.dataTransfer?.files.length) {
      setStatus('That file is not an image')
      return
    }
    const url = (e.dataTransfer?.getData('text/uri-list') ?? '').split(/\r?\n/).find((line) => line && !line.startsWith('#'))
    if (url) card.image = url.trim()
  }
</script>

<h2>Edit card</h2>

<div class="row">
  <div class="field" style:flex="3">
    <label for="name">Name</label>
    <input id="name" value={card.name} oninput={(e) => setLinkedField(app.project.cards, card, 'name', e.currentTarget.value)} />
  </div>
  <div class="field">
    <label for="level">Level</label>
    <input id="level" value={card.level} oninput={(e) => setLinkedField(app.project.cards, card, 'level', e.currentTarget.value)} />
  </div>
</div>

<div class="row">
  <div class="field">
    <label for="type">Type</label>
    <div class="type">
      <span class="swatch" style:background={getTypeDef(card.type).color}></span>
      <select id="type" value={card.type} onchange={(e) => changeType(e.currentTarget.value)}>
        {#if !isKnownType(card.type)}
          <option value={card.type}>Unknown: {card.type}</option>
        {:else if !isInEdition(card.type, edition)}
          <option value={card.type}>Not in this edition: {getTypeDef(card.type).label}</option>
        {/if}
        {#each CATEGORIES.filter((c) => offeredTypes.some((t) => t.category === c)) as category (category)}
          <optgroup label={CATEGORY_LABELS[category]}>
            {#each offeredTypes.filter((t) => t.category === category) as t (t.id)}
              <option value={t.id}>{t.label}</option>
            {/each}
          </optgroup>
        {/each}
        {#if ownTypes.length}
          <optgroup label="Your types">
            {#each ownTypes as t (t.id)}
              <option value={t.id}>{t.label}</option>
            {/each}
          </optgroup>
        {/if}
      </select>
    </div>
    {#if !isKnownType(card.type)}
      <div class="hint warn">Not a known type. Pick one from the list.</div>
    {/if}
  </div>
  <div class="field" style:flex="0 0 80px">
    <label for="count">Copies</label>
    <input id="count" type="number" min="1" bind:value={card.count} />
  </div>
</div>

{#if linkable}
  <div class="field character">
    <label for="character">{noun[0].toUpperCase()}{noun.slice(1)} this card belongs to</label>
    <select id="character" bind:value={() => card.character, pickCharacter}>
      <option value="">Not linked</option>
      {#each groups as g (g.id)}
        <option value={g.id}>{g.name}</option>
      {/each}
      <option value="new">New {noun}</option>
    </select>
    {#if kind === 'character'}
      <div class="hint">Linked cards share name and level and print together as one character sheet.</div>
    {:else}
      <div class="hint">Links an alt role's front with its role side. They share their name.</div>
    {/if}
    {#if namesakes.length}
      <div class="actions"><button type="button" onclick={linkNamesakes}>Link with the {namesakes.length} other card{namesakes.length > 1 ? 's' : ''} named {card.name}</button></div>
    {/if}
    {#if group}
      <div class="members">
        <span class="label">Cards of {group.name}</span>
        <ul>
          {#each members as c (c.id)}
            <li>
              <span class="num">{app.project.cards.indexOf(c) + 1}.</span>
              {#if c.id === card.id}
                <span>{memberLabel(c)}</span><span class="this">this card</span>
              {:else}
                <a href="#{c.id}" onclick={(e) => { e.preventDefault(); app.selectedId = c.id }}>{memberLabel(c)}</a>
              {/if}
            </li>
          {/each}
        </ul>
        <div class="actions">
          {#if kind === 'character'}
            {#if !memberTypes.has('character-front')}<button type="button" onclick={() => addLinked('character-front')}>Add a front card</button>{/if}
            {#if !memberTypes.has('character-skills')}<button type="button" onclick={() => addLinked('character-skills')}>Add a skills card</button>{/if}
            <button type="button" onclick={() => addLinked('character-role')}>Add a role card</button>
            {#if edition === '1e'}
              {#if !memberTypes.has('token')}<button type="button" onclick={() => addLinked('token')}>Add a token</button>{/if}
              {#if !memberTypes.has('token-back')}<button type="button" onclick={() => addLinked('token-back')}>Add a token back</button>{/if}
            {/if}
          {:else}
            {#if !memberTypes.has('character-role-alt-front')}<button type="button" onclick={() => addLinked('character-role-alt-front')}>Add an alt front card</button>{/if}
            <button type="button" onclick={() => addLinked('character-role-alt')}>Add an alt role card</button>
          {/if}
          <button type="button" title="Copies all {members.length} cards as a new linked {noun}" onclick={() => duplicateCharacterOf(group.id)}>Duplicate {noun}</button>
          <button type="button" class="danger" title="Deletes all {members.length} cards of this {noun}" onclick={() => deleteCharacter(group.id)}>Delete {noun}</button>
        </div>
        {#if linkCandidates.length}
          <select aria-label="Link an existing card" value="" onchange={(e) => { linkExisting(e.currentTarget.value); e.currentTarget.value = '' }}>
            <option value="">Link an existing card (it takes this name{kind === 'character' ? ' and level' : ''})...</option>
            {#each linkCandidates as c (c.id)}
              <option value={c.id}>{candidateLabel(c)}</option>
            {/each}
          </select>
        {/if}
        {#if balance.length}
          <details class="balance">
            <summary>Balance: {#if offBalance}<span class="warn">{offBalance} off</span>{:else}matches the rulebook{/if}</summary>
            <table>
              <tbody>
                {#each balance as { card: c, checks } (c.id)}
                  <tr><th colspan="2">{memberLabel(c)}</th></tr>
                  {#each checks as check (check.label)}
                    <tr class:warn={!check.ok}>
                      <td>{check.label}</td>
                      <td>{check.value} / {check.atMost ? 'max ' : ''}{check.target}</td>
                    </tr>
                  {/each}
                {/each}
              </tbody>
            </table>
            <div class="hint">Rulebook guidelines for homemade characters (p. {edition === '1e' ? 19 : 23}). Nothing stops you from going off them.</div>
          </details>
        {/if}
      </div>
    {/if}
  </div>
{/if}

{#if fronts.length}
  <div class="field">
    <span class="label">Printed on the back of</span>
    {#each fronts as front (front.id)}
      <div class="front">
        <a href="#{front.id}" onclick={(e) => { e.preventDefault(); app.selectedId = front.id }}>{candidateLabel(front)}</a>
        <button type="button" onclick={() => (front.back = '')}>Unlink</button>
      </div>
    {/each}
    <div class="hint">In the PDFs this card has no spot of its own; it prints behind the card above.</div>
  </div>
{:else if canHaveBack(card)}
  <div class="field">
    <label for="back-card">Back of this card</label>
    {#key card.id}
      <CardPicker id="back-card" cards={backOptions} value={backId} label={candidateLabel} placeholder="None. Search by name, type, trait" onpick={(id) => (card.back = id)} />
    {/key}
    {#if backSide && !backId}
      <div><button type="button" onclick={addBackSide}>{typeId === 'location' ? '+ Closed side' : '+ Back side'}</button></div>
    {/if}
    {#if backId}<div class="hint">The PDFs print both as one double-sided card.</div>{/if}
    {#if backId && isShuffled(card)}<div class="hint">This type gets shuffled into decks, and a different back gives the card away. Best when it stays faceup or a proxy is shuffled in its place.</div>{/if}
  </div>
{/if}

{#snippet traitsField()}
  <div class="field">
    <label for="traits">Traits</label>
    {#key card.id}
      <TraitPicker id="traits" value={card.traits} entries={setTraits} onadd={rememberTraits} onchange={(traits) => (card.traits = traits)} />
    {/key}
  </div>
{/snippet}

{#if kinds.length}
  <div class="field">
    <label for="subtype">{typeId === 'story-bane' ? 'Story bane type' : 'Type box'}</label>
    <select id="subtype" value={cardKind(card.type, card.subtype)} onchange={(e) => (card.subtype = e.currentTarget.value)}>
      {#if !kinds.includes(cardKind(card.type, card.subtype))}
        <option value={card.subtype}>Other: {card.subtype}</option>
      {/if}
      {#each kinds as kind (kind)}
        <option value={kind}>{kind}</option>
      {/each}
    </select>
  </div>
{/if}

{#if customLayout !== 'tracker' && !['character-front', 'character-skills', 'character-role', 'character-role-alt', 'character-role-alt-front', 'token', 'token-back', 'wildcard', 'bane-roster'].includes(typeId)}
{#if !twoSided}{@render traitsField()}{/if}
{#if edition === '2e'}
<div class="field">
  <span class="label">Special traits (bars above traits, top to bottom)</span>
  {#each card.specialTraits as special, i (i)}
    <div class="type special">
      <input aria-label="Special trait {i + 1}" list="special-traits" placeholder="Loot, Trigger or your own" bind:value={special.name} />
      <input aria-label="Special trait {i + 1} color" type="color" value={specialTraitColor(special)} oninput={(e) => (special.color = e.currentTarget.value)} />
      {#if special.color}
        <button type="button" title="Use the default color" onclick={() => (special.color = '')}>Auto</button>
      {/if}
      <button type="button" aria-label="Remove special trait {i + 1}" onclick={() => card.specialTraits.splice(i, 1)}>x</button>
    </div>
  {/each}
  <datalist id="special-traits">
    {#each SPECIAL_TRAITS as s (s.name)}
      <option value={s.name}></option>
    {/each}
  </datalist>
  <div><button type="button" onclick={() => card.specialTraits.push({ name: '', color: '' })}>+ Special trait</button></div>
</div>
{/if}
{/if}

{#snippet descriptionField()}
  <div class="field">
    <label for="flavor">Description</label>
    <textarea id="flavor" rows="4" use:suggestRefs={cardTextSuggestions} bind:value={card.flavor}></textarea>
    <div class="hint">The art on this side turns sepia.</div>
  </div>
{/snippet}

{#if typeId === 'location' || typeId === 'location-back'}
{#if typeId === 'location-back'}
  {@render descriptionField()}
  <div class="field">
    <div class="hint">Below, fill in only what still applies after the location is closed. Empty sections aren't printed.</div>
  </div>
{/if}
{#each locationSections(typeId, edition) as section (section.key)}
  <div class="field">
    <label for={section.key}>{section.heading}</label>
    <textarea id={section.key} rows="2" use:suggestRefs={cardTextSuggestions} bind:value={card[section.key]}></textarea>
  </div>
{/each}
{#if typeId === 'location'}
<div class="field">
  <span class="label">Deck list</span>
  <table class="deck">
    <thead>
      {#if edition === '2e'}<tr><th></th>{#each DECK_SIZES as size (size)}<th>{size}</th>{/each}</tr>{/if}
    </thead>
    <tbody>
      {#each DECK_TYPES as t (t)}
        <tr>
          <th>{t}</th>
          {#each deckColumns as size, i (size)}
            <td><input aria-label={edition === '1e' ? t : `${t} ${size}`} bind:value={card.deck[t][i]} /></td>
          {/each}
        </tr>
      {/each}
    </tbody>
    <tfoot>
      <tr><th>Total</th>{#each deckTotals(card.deck).slice(0, deckColumns.length) as total, i (i)}<td>{total}</td>{/each}</tr>
    </tfoot>
  </table>
  {#if edition === '2e'}<div class="hint">Cards dealt to build a small, medium or large location. Per the rulebook (p. 18), medium is typically 9 cards, small 3 fewer and large 3 more, not counting story banes.</div>{/if}
</div>
{/if}
{#if card.powers.trim()}
  <div class="field">
    <label for="powers">Other text ({edition === '1e' ? 'not printed in first edition' : 'printed after the sections'})</label>
    <textarea id="powers" rows="3" use:suggestRefs={cardTextSuggestions} bind:value={card.powers}></textarea>
  </div>
{/if}
{:else if twoSided}
{#if typeId === 'scenario'}
  <div class="field">
    <label for="villain">Villain (empty: none, commas between several)</label>
    <input id="villain" bind:value={card.villain} />
  </div>
{/if}
{#if storyFields}
  <div class="field">
    <label for="list">{storyFields.list}</label>
    <textarea id="list" rows={typeId === 'scenario-back' ? 8 : 5} bind:value={card.list}></textarea>
    <div class="hint">{storyFields.listHint}</div>
  </div>
{/if}
{#if storyFields?.during}
  <div class="field">
    <label for="powers">{storyFields.during}{typeId === 'scenario' ? '' : ' (empty: no box)'}</label>
    <textarea id="powers" rows="6" bind:value={card.powers}></textarea>
    <div class="hint">**bold**, *italic*, - bullet, blank line = paragraph break. The box grows, then text shrinks to fit.</div>
  </div>
  <div class="field">
    <label for="reward">Reward</label>
    <textarea id="reward" rows="2" bind:value={card.reward}></textarea>
  </div>
{/if}
{#if isBackSide(card.type)}{@render descriptionField()}{/if}
{:else if isToken}
{#if typeId === 'token'}
  {@render traitsField()}
{:else}
  <div class="field">
    <label for="flavor">Biography</label>
    <textarea id="flavor" rows="6" use:suggestRefs={cardTextSuggestions} bind:value={card.flavor}></textarea>
  </div>
{/if}
{:else if typeId === 'character-front'}
{#if edition === '1e'}{@render traitsField()}{/if}
<div class="field">
  <label for="favoredCard">Favored card{edition === '1e' ? ' type' : ''}</label>
  <input id="favoredCard" placeholder="e.g. Blessing" bind:value={card.favoredCard} />
</div>
<div class="field">
  <span class="label">Deck list (count, then feat counts: 7 8 9 10)</span>
  <table class="deck">
    <tbody>
      {#each CHARACTER_DECK_TYPES as t (t)}
        <tr>
          <th>{t}</th>
          <td><input class="counts" aria-label="{t} counts" bind:value={card.characterDeck[t]} /></td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
{#if edition === '2e'}
<div class="field">
  <label for="cohort">Cohort (empty: none)</label>
  <input id="cohort" placeholder="e.g. Familiar" bind:value={card.cohort} />
</div>
{/if}
{:else if typeId === 'character-skills' || typeId === 'character-role' || typeId === 'character-role-alt'}
{#if typeId === 'character-role' || typeId === 'character-role-alt'}
  <div class="field">
    <label for="roleName">Role name</label>
    <input id="roleName" placeholder="e.g. Dedicant of the Still Mind" bind:value={card.roleName} />
  </div>
{/if}
<div class="row">
  <div class="field" style:flex="0 0 140px">
    <label for="handSize">Hand size</label>
    <input id="handSize" placeholder="e.g. 5 6" bind:value={card.handSize} />
  </div>
  <div class="field">
    <label for="proficiencies">{edition === '1e' ? 'Proficient with (comma separated, [ ] = not checked yet)' : 'Proficiencies (comma separated, 3 per row)'}</label>
    <input id="proficiencies" placeholder={edition === '1e' ? 'e.g. Light Armors, [ ] Heavy Armors, Weapons' : 'e.g. Light Armor, [ ] Heavy Armor, Weapons'} bind:value={card.proficiencies} />
  </div>
</div>
{#if typeId === 'character-skills'}
{@render traitsField()}
<div class="field">
  <label for="skills">Skills (one attribute per line, its skills below it)</label>
  <textarea id="skills" rows="8" placeholder={'e.g.\nStrength d8 +1 +2 +3\nMelee: Strength +1\nDexterity d8 +1 +2 +3'} bind:value={card.skills}></textarea>
  <div class="hint">Hand size: count, then counts behind feat boxes. Skills: attribute, die, then feat labels (+1 +2). A line with a colon goes under the attribute above it.</div>
</div>
{/if}
<div class="field">
  <label for="powers">Powers</label>
  <textarea id="powers" rows="9" use:suggestRefs={cardTextSuggestions} bind:value={card.powers}></textarea>
  <div class="hint">**bold**, *italic*, - bullet, {edition === '1e' ? 'each line = its own row' : 'blank line = paragraph break'}, [ ] = feat box{REF_HINT}.</div>
</div>
{:else if typeId === 'wildcard'}
{#each Array.from({ length: WILDCARD_SLOTS }, (_, i) => i) as i (i)}
  <div class="field wildcard">
    <label for="wildcard-title-{i}">Wildcard {i + 1}</label>
    <input id="wildcard-title-{i}" placeholder="Title" bind:value={card.wildcard[i].title} />
    <textarea aria-label="Wildcard {i + 1} text" rows="2" use:suggestRefs={cardTextSuggestions} bind:value={card.wildcard[i].text}></textarea>
  </div>
{/each}
<div class="hint">Empty ones print as empty boxes. A box grows to fit its text, the ones above move up; text shrinks only when they hit the title.</div>
{:else if typeId === 'bane-roster'}
<div class="field">
  <span class="label">Roster (column names, then one story bane per cell with its level, e.g. "Thug (0)")</span>
  <table class="roster">
    <thead>
      <tr><th></th>{#each ROSTER_INDEXES as c (c)}<th><input aria-label="Column {c + 1} name" placeholder="{c + 1}." bind:value={card.roster.columns[c]} /></th>{/each}</tr>
    </thead>
    <tbody>
      {#each ROSTER_INDEXES as r (r)}
        <tr>
          <th>{r + 1}</th>
          {#each ROSTER_INDEXES as c (c)}
            <td><input aria-label="Row {r + 1} column {c + 1}" bind:value={card.roster.cells[r][c]} /></td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
<div class="field">
  <label for="powers">Text under the table</label>
  <textarea id="powers" rows="3" use:suggestRefs={cardTextSuggestions} bind:value={card.powers}></textarea>
  <div class="hint"># = adventure level symbol. The table grows up when cells wrap or the text needs more lines; everything shrinks only when it hits the title.</div>
</div>
{:else if customLayout === 'tracker'}
<div class="field">
  <label for="powers">Text over the art</label>
  <textarea id="powers" rows="3" use:suggestRefs={cardTextSuggestions} bind:value={card.powers}></textarea>
</div>
<div class="field">
  <label for="subtype">Column heading</label>
  <input id="subtype" placeholder="Name" bind:value={card.subtype} />
</div>
<div class="field">
  <label for="list">List (one per line, [x] = already checked)</label>
  <textarea id="list" rows="8" placeholder={'e.g.\nFalsin Deek\n[x] Smiths of Wati'} bind:value={card.list}></textarea>
  <div class="hint">Two columns, at least 6 rows each.</div>
</div>
{:else if typeId === 'character-role-alt-front'}
<div class="field">
  <label for="powers">Powers</label>
  <textarea id="powers" rows="6" use:suggestRefs={cardTextSuggestions} bind:value={card.powers}></textarea>
  <div class="hint">**bold**, *italic*, - bullet, blank line = paragraph break, [ ] = feat box{REF_HINT}.</div>
</div>
{:else if !PROXY_TYPES.includes(typeId)}
{#if typeId !== 'loot'}
<div class="row">
  <div class="field">
    <label for="checkLabel">Check label</label>
    <input id="checkLabel" placeholder={defaultCheckLabel(card.type) || '(none)'} bind:value={card.checkLabel} />
  </div>
</div>
<div class="field">
  <label for="check">Check (one per line: "Strength or Melee 8", second line may start with OR / THEN)</label>
  <textarea id="check" rows="2" bind:value={card.check}></textarea>
  <CheckTester {card} />
</div>
{/if}

<div class="field">
  <label for="powers">Powers</label>
  <textarea id="powers" rows="9" use:suggestRefs={cardTextSuggestions} bind:value={card.powers}></textarea>
  <div class="hint">**bold**, *italic*, # HEADING line{edition === '1e' ? ' (like # Recharge, prints as a black bar)' : ''}, - bullet, blank line = paragraph break, more blank lines = more space (also at the end), --- = divider, [ ] = feat box{REF_HINT}. Box grows, then text shrinks to fit.</div>
</div>
{/if}

{#if typeId === 'blessing' && edition === '2e'}
  <div class="field">
    <label for="hour">When this is the hour</label>
    <textarea id="hour" rows="2" use:suggestRefs={cardTextSuggestions} bind:value={card.hour}></textarea>
  </div>
{/if}

{#if customLayout !== 'tracker' && !twoSided && !isToken && !(unprintedFlavor && !card.flavor.trim()) && typeId !== 'character-role-alt-front' && typeId !== 'wildcard' && typeId !== 'bane-roster' && !PROXY_TYPES.includes(typeId)}
<div class="field">
  <label for="flavor">{unprintedFlavor ? 'Description (not printed in first edition; use the token back)' : typeId === 'character-front' ? 'Description' : typeId === 'character-role' || typeId === 'character-role-alt' ? 'Role text (under the role name)' : 'Flavor text'}</label>
  <textarea id="flavor" rows="2" use:suggestRefs={cardTextSuggestions} bind:value={card.flavor}></textarea>
</div>
{/if}

{#if !noArt}
<h3 class="section">Art</h3>
<div class="art-drop" class:dragging={artDragDepth > 0} data-testid="art-drop" role="region" aria-label="Drop art here" ondragenter={artDragEnter} ondragover={artDragOver} ondragleave={artDragLeave} ondrop={artDrop}>
<div class="hint section-hint">Fills the art window. Scale, move, rotate or mirror it to frame it.</div>
<label class="drop-box">
  {artDragDepth > 0 ? 'Drop to use as art' : 'Drop an image here, or click to choose one'}
  <input id="upload" type="file" accept="image/*" hidden onchange={(e) => uploadImage(e.currentTarget.files, 'image')} />
</label>
<div class="row">
  <div class="field">
    <label for="image">Image (library filename or URL)</label>
    <div class="clearable">
      <input id="image" list="image-names" bind:value={card.image} />
      {#if card.image}<button class="clear" type="button" title="Clear art" aria-label="Clear art" onclick={() => (card.image = '')}>&times;</button>{/if}
    </div>
    <datalist id="image-names">
      {#each imageNames as n (n)}
        <option value={n}></option>
      {/each}
    </datalist>
  </div>
</div>

<div class="row art-adjust">
  <div class="field">
    <label for="art-scale">Scale %</label>
    <div class="slider">
      <input type="range" min="10" max="300" step="1" bind:value={card.imageScale} />
      <input id="art-scale" type="number" min="1" step="1" bind:value={card.imageScale} />
    </div>
  </div>
  <div class="field">
    <label for="art-x">Move X %</label>
    <div class="slider">
      <input type="range" min="-100" max="100" step="0.5" bind:value={card.imageX} />
      <input id="art-x" type="number" step="0.5" bind:value={card.imageX} />
    </div>
  </div>
  <div class="field">
    <label for="art-y">Move Y %</label>
    <div class="slider">
      <input type="range" min="-100" max="100" step="0.5" bind:value={card.imageY} />
      <input id="art-y" type="number" step="0.5" bind:value={card.imageY} />
    </div>
  </div>
  <div class="field">
    <label for="art-rotation">Rotate °</label>
    <div class="slider">
      <input type="range" min="-180" max="180" step="0.5" bind:value={card.imageRotation} />
      <input id="art-rotation" type="number" step="0.5" bind:value={card.imageRotation} />
    </div>
  </div>
  <div class="field art-buttons">
    <button id="art-mirror" type="button" aria-pressed={card.imageMirror} class:on={card.imageMirror} onclick={() => (card.imageMirror = !card.imageMirror)}>Mirror</button>
    <button id="art-reset" onclick={() => { card.imageScale = 100; card.imageX = 0; card.imageY = 0; card.imageRotation = 0; card.imageMirror = false }}>Reset</button>
  </div>
</div>
</div>
{/if}

<h3 class="section">Set info</h3>
<div class="hint section-hint">The set name, icon and bottom line printed on this card. Empty uses the set's.</div>
<div class="row">
  <div class="field">
    <label for="card-set">Set</label>
    <input id="card-set" placeholder={card.setIcon.trim() ? '' : app.project.settings.setName} bind:value={card.set} />
  </div>
  <div class="field">
    <label for="set-icon">Set icon</label>
    <input id="set-icon" list="image-names" placeholder={card.set.trim() ? '' : app.project.settings.setIcon} bind:value={card.setIcon} />
  </div>
  <div class="field" style:flex="0 0 auto">
    <label for="upload-set-icon">&nbsp;</label>
    <label class="upload">
      Upload<input id="upload-set-icon" type="file" accept="image/*" hidden onchange={(e) => uploadImage(e.currentTarget.files, 'setIcon')} />
    </label>
  </div>
</div>

<div class="field">
  <label for="card-license-line">Line at the bottom</label>
  <input id="card-license-line" placeholder={setBottomLine(app.project.settings) || 'No line'} bind:value={card.licenseLine} />
</div>

<style>
  .type { display: flex; gap: 6px; align-items: center; }
  .type select { flex: 1; }
  .special { margin-bottom: 4px; }
  .character .actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .members { margin-top: 8px; padding: 8px 10px; border: 1px solid var(--line); background: var(--inset); }
  .members ul { list-style: none; margin: 2px 0 4px; padding: 0; }
  .members li { display: flex; gap: 6px; align-items: baseline; padding: 2px 0; font-size: 14px; }
  .members a { color: var(--accent); }
  .members .num { color: var(--muted); min-width: 2.2em; text-align: right; }
  .members .this { color: var(--muted); font-size: 12px; }
  .members select { margin-top: 8px; width: 100%; }
  .members .danger { color: var(--danger); }
  .front { display: flex; gap: 8px; align-items: center; margin-bottom: 4px; }
  .front a { color: var(--accent); }
  .balance { margin-top: 8px; font-size: 13px; }
  .balance summary { cursor: pointer; }
  .balance table { border-collapse: collapse; margin: 4px 0; }
  .balance th { text-align: left; font-weight: 500; padding: 6px 0 2px; }
  .balance td { padding: 1px 16px 1px 0; }
  .special input { flex: 1; min-width: 0; }
  .special input[type="color"] { flex: 0 0 44px; width: 44px; padding: 2px; }
  .clearable { position: relative; }
  .clearable input { width: 100%; padding-right: 28px; box-sizing: border-box; }
  .clear { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); padding: 0 6px; border: none; background: none; color: var(--muted); font-size: 18px; line-height: 1; cursor: pointer; }
  .clear:hover { color: var(--text); }
  .art-adjust { flex-wrap: wrap; row-gap: 0; }
  .section { font-size: 14px; color: var(--text); margin: 18px 0 0; padding-top: 12px; border-top: 1px solid var(--line); }
  .section-hint { margin: 2px 0 10px; }
  .art-adjust > .field { flex: 1 1 40%; min-width: 0; }
  .art-adjust > .field:last-child { flex: 1 0 100%; }
  .art-buttons { display: flex; gap: 6px; }
  .art-buttons button.on { border-color: var(--accent); background: var(--tint); }
  .art-drop { border-radius: 4px; outline: 2px dashed transparent; padding: 2px 6px 0; margin: 6px -6px 0; }
  .art-drop > .section-hint { margin-top: 0; }
  .art-drop.dragging { outline-color: var(--accent); }
  .drop-box { display: flex; align-items: center; justify-content: center; min-height: 64px; margin-bottom: 10px; padding: 8px; border: 2px dashed var(--line); border-radius: 6px; color: var(--muted); font-size: 14px; text-align: center; cursor: pointer; }
  .drop-box:hover, .art-drop.dragging .drop-box { border-color: var(--accent); color: var(--text); background: var(--tint); }
  .slider { display: flex; gap: 6px; align-items: center; }
  .slider input[type="range"] { flex: 1; min-width: 0; padding: 0; }
  .slider input[type="number"] { width: 4.5em; flex: 0 0 auto; }
  .label { display: block; color: var(--muted); font-size: 12px; margin-bottom: 3px; }
  .deck { border-collapse: collapse; }
  .deck th { font-weight: 500; text-transform: capitalize; text-align: left; padding: 0 8px 0 0; font-size: 13px; }
  .deck thead th { text-align: center; }
  .deck tfoot th, .deck tfoot td { padding-top: 4px; font-size: 13px; }
  .deck tfoot td { text-align: center; }
  .deck td input { width: 44px; text-align: center; padding: 3px; }
  .deck td input.counts { width: 140px; text-align: left; }
  .swatch { width: 14px; height: 14px; border-radius: 3px; flex: none; }
  .wildcard textarea { margin-top: 4px; }
  .roster { border-collapse: collapse; width: 100%; table-layout: fixed; }
  .roster th { font-weight: 500; font-size: 12px; padding: 0 4px 0 0; }
  .roster thead th:first-child, .roster tbody th { width: 16px; }
  .roster input { width: 100%; padding: 3px; font-size: 12px; box-sizing: border-box; }
</style>
