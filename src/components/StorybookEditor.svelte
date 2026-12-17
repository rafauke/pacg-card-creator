<script lang="ts">
  import { tick } from 'svelte'
  import { askConfirm } from '../ask.svelte'
  import { bookSuggestions, type Shelf } from '../storybook/state.svelte'
  import { startRef, suggestRefs } from '../suggest/box.svelte'
  import type { RefKind } from '../suggest/match'
  import { adjustSpacing, appendBackCover, insertAfterCover, insertBlock, placeImage, prependCover, type Edit } from '../storybook/editing'
  import { CREDITS_PAGE, HAS_CREDITS } from '../storybook/credits'
  import type { SpacingKey } from '../storybook/spacing'
  import { highlightStorybook } from '../storybook/highlight'
  import { setStatus } from '../state.svelte'
  import { openHelp } from '../help/help.svelte'

  let { shelf }: { shelf: Shelf } = $props()

  let area: HTMLTextAreaElement
  let imageInput: HTMLInputElement
  let backdrop: HTMLPreElement
  let dragging = $state(false)

  const COVER = ':::cover cover-art.jpg\nStorybook: Title\nAdventure Path for 1-6 characters\n:::\n'
  const BACK_COVER = ':::backcover back-art.jpg\nA few lines about the adventure.\n:::\n'

  const STORY_SNIPPETS: { label: string; text: string }[] = [
    { label: 'Page break', text: '\n\\page\n\n# Adventure title\n\n' },
    { label: 'Scenario', text: '## Scenario 1A: Title\n\n### Read the Following Aloud:\n\n:::columns 2\nRead-aloud text.\n:::\n' },
    { label: 'Story banes', text: ':::table Story Banes\n**Danger** | \n**Villain** | \n**Henchmen (Closing)** | \n:::\n' },
    { label: 'Locations', text: ':::table Locations\n1 | \n1 | \n2 | \n3 | \n4 | \n5 | \n6 | \n:::\n' },
    { label: 'Setup', text: ':::setup\nSetup instructions.\n:::\n' },
    { label: 'During scenario', text: ':::box During This Scenario\nSpecial rules.\n:::\n' },
    { label: 'Development', text: '### Development:\n\n:::columns 2\nWhat happens after the scenario.\n:::\n' },
    { label: 'Reward', text: ':::reward\nEach character gets a hero point.\n:::\n' },
    { label: 'Scenario list', text: ':::table Complete These Scenarios in This Order: | N | H | L\n**1A** | Scenario name *(page 2)*\n:::\n' },
    { label: '2 columns', text: ':::columns 2\nLeft\n\n\\column\n\nRight\n:::\n' },
    { label: 'Art', text: ':::art image-name.jpg 85\n' },
    { label: 'Keyword check', text: ':::choices\nIf you have {{Keyword}} -> entry-name\nOtherwise -> other-entry\n:::\n' },
    { label: 'Outcomes', text: '### Development:\n\n:::choices\nIf you won -> scenario-won\nIf you lost -> scenario-lost\nIf you defeated the villain with 20 or more cards left in the hourglass -> scenario-triumph\n:::\n' },
  ]

  const JOURNAL_SNIPPETS: { label: string; text: string }[] = [
    { label: 'Entry', text: ':::entry entry-name\nWhat happens. Then go to [[other-entry]].\n:::\n' },
    { label: 'Choices', text: ':::choices\nIf you open the door -> entry-name\nIf you walk away -> other-entry\n:::\n' },
    { label: 'Keywords', text: ':::keywords\nFirst Keyword\nSecond Keyword\n:::\n' },
    { label: 'Gain keyword', text: ':::gain Keyword\n' },
    { label: 'Keyword check', text: ':::choices\nIf you have {{Keyword}} -> entry-name\nOtherwise -> other-entry\n:::\n' },
    { label: 'Page break', text: '\n\\page\n\n# Journal title\n\n' },
    { label: 'Box', text: ':::box Title\nText.\n:::\n' },
    { label: 'Art', text: ':::art image-name.jpg 60\n' },
  ]

  const REF_BUTTONS: { label: string; kind: RefKind; title: string }[] = [
    { label: 'Journal ref', kind: 'entry', title: "Prints a journal entry's number. Or type [[" },
    { label: 'Use keyword', kind: 'keyword', title: "Prints one of the journal's keywords. Or type {{" },
    { label: 'Card', kind: 'card', title: 'Names a card from the card set. Or type <<' },
  ]

  const SPACING_BUTTONS: { label: string; key: SpacingKey; step: number }[] = [
    { label: 'Letters -', key: 'letters', step: -1 },
    { label: 'Letters +', key: 'letters', step: 1 },
    { label: 'Words -', key: 'words', step: -2 },
    { label: 'Words +', key: 'words', step: 2 },
  ]

  const SNIPPETS = $derived(shelf.kind === 'journal' ? JOURNAL_SNIPPETS : STORY_SNIPPETS)
  const COVER_TEXT = $derived(shelf.kind === 'journal' ? ':::cover cover-art.jpg\nJournal: Title\nRead only the entry you are sent to\n:::\n' : COVER)

  const images = $derived(Object.entries(shelf.book.images))
  const highlighted = $derived(highlightStorybook(shelf.book.markdown))

  function syncScroll() {
    backdrop.scrollTop = area.scrollTop
    backdrop.scrollLeft = area.scrollLeft
  }
  const hasCover = $derived(/^\s*:::\s*cover\b/im.test(shelf.book.markdown))
  const hasCredits = $derived(HAS_CREDITS.test(shelf.book.markdown))
  const hasBackCover = $derived(/^\s*:::\s*backcover\b/im.test(shelf.book.markdown))

  function updateCaret() {
    shelf.caretLine = area.value.slice(0, area.selectionStart).split('\n').length - 1
  }

  function apply(edit: Edit, keepScroll = false) {
    const scrollTop = area.scrollTop
    shelf.book.markdown = edit.text
    tick().then(() => {
      area.setSelectionRange(edit.anchor ?? edit.caret, edit.caret)
      area.focus()
      if (keepScroll) area.scrollTop = scrollTop
      updateCaret()
    })
  }

  function insert(text: string) {
    apply(insertBlock(area.value, area.selectionStart, text, area.selectionEnd))
  }

  function space(key: SpacingKey, step: number) {
    const edit = adjustSpacing(area.value, area.selectionStart, area.selectionEnd, key, step)
    if (edit) apply(edit, true)
    else setStatus('Select some words, or put the cursor in a paragraph')
  }

  function useImage(name: string) {
    apply(placeImage(area.value, area.selectionStart, name))
  }

  async function addFiles(files: Iterable<File>) {
    const names = await shelf.addImages(files)
    if (names.length) useImage(names[0])
  }

  async function onPaste(e: ClipboardEvent) {
    const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    e.preventDefault()
    await addFiles(files)
  }

  async function onDrop(e: DragEvent) {
    dragging = false
    const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    e.preventDefault()
    await addFiles(files)
  }

  function onDragOver(e: DragEvent) {
    if (![...(e.dataTransfer?.types ?? [])].includes('Files')) return
    e.preventDefault()
    dragging = true
  }

  async function remove(name: string) {
    const id = shelf.id
    const used = shelf.book.markdown.includes(name)
    if (used && !(await askConfirm({ title: `Remove "${name}"?`, text: "It's used in the text.", confirmLabel: 'Remove image' }))) return
    if (id === shelf.id) shelf.removeImage(name)
  }

  async function pickFiles(files: FileList | null) {
    if (files?.length) await addFiles(files)
    imageInput.value = ''
  }
</script>

<div class="editor">
  <div class="snippets">
    <button disabled={hasCover} title={hasCover ? `This ${shelf.noun} has a cover` : 'Adds a cover as the first page'} onclick={() => apply(prependCover(area.value, COVER_TEXT))}>Cover</button>
    <button disabled={hasBackCover} title={hasBackCover ? `This ${shelf.noun} has a back cover` : 'Adds a back cover as the last page'} onclick={() => apply(appendBackCover(area.value, BACK_COVER))}>Back cover</button>
    <button disabled={hasCredits} title={hasCredits ? `This ${shelf.noun} has a credits page` : 'Adds a credits page after the cover, with examples to fill in'} onclick={() => apply(insertAfterCover(area.value, CREDITS_PAGE))}>Credits</button>
    {#each SNIPPETS as s (s.label)}
      <button onclick={() => insert(s.text)}>{s.label}</button>
    {/each}
    {#each REF_BUTTONS as b (b.kind)}
      <button title={b.title} onmousedown={(e) => e.preventDefault()} onclick={() => startRef(area, b.kind)}>{b.label}</button>
    {/each}
    {#each SPACING_BUTTONS as b (b.label)}
      <button onclick={() => space(b.key, b.step)} title="{b.step < 0 ? 'Less' : 'More'} space between {b.key} in the selected text, or in the paragraph at the cursor">{b.label}</button>
    {/each}
  </div>
  <div class="images">
    <button class="add" onclick={() => imageInput.click()} title="Add images (or drop / paste them into the text)">+ Image</button>
    {#each images as [name, src] (name)}
      <div class="thumb" title="{name}: click to use at the cursor">
        <button class="pick" onclick={() => useImage(name)}><img src={shelf.imageUrl(src)} alt={name} loading="lazy" decoding="async" /></button>
        <button class="x" onclick={() => remove(name)} title="Remove {name}">x</button>
      </div>
    {:else}
      <span class="hint">Drop or paste images into the text, or use + Image. Click a thumbnail to put it at the cursor.</span>
    {/each}
  </div>
  <div class="code">
  <pre bind:this={backdrop} class="backdrop" aria-hidden="true">{@html highlighted}</pre>
  <textarea
    class:dragging
    bind:this={area}
    bind:value={shelf.book.markdown}
    use:suggestRefs={() => bookSuggestions(shelf)}
    spellcheck="true"
    onkeyup={updateCaret}
    onclick={updateCaret}
    onselect={updateCaret}
    onpaste={onPaste}
    ondrop={onDrop}
    ondragover={onDragOver}
    ondragleave={() => (dragging = false)}
    onscroll={syncScroll}
    oninput={syncScroll}
  ></textarea>
  </div>
  <input bind:this={imageInput} type="file" accept="image/*" multiple hidden onchange={(e) => pickFiles(e.currentTarget.files)} />
  <details>
    <summary>Syntax <button class="help-link" onclick={(e) => { e.preventDefault(); openHelp('reference') }}>Full help</button></summary>
    <ul>
      <li><code>:::cover art.jpg logo=logo.png</code> first line title, next lines subtitle, closed by <code>:::</code>; on its own page. <code>:::backcover art.jpg</code> with optional text; always the last page</li>
      <li><code># Title</code> header band text, kept on the next pages until changed</li>
      <li><code>## Scenario 1A: Name</code> scenario title, <code>### Development:</code> red section heading, <code>#### Adventure 1 [ ]N [ ]H [ ]L</code> bold heading with check boxes on the right</li>
      <li><code>\page</code> new page, <code>\column</code> next column inside <code>:::columns</code></li>
      <li>Line ending in <code>\</code> breaks the line there; <code>lamp\ oil</code> keeps two words on one line; <code>some\-thing</code> hyphenates only there if a word must split. <code>:::columns 2 keep</code> never splits a paragraph between columns</li>
      <li><code>{'[some words]{letters=-2 words=-4}'}</code> less space between letters and words, plus for more; use either or both. <code>{'{letters=-2}'}</code> at the end of a paragraph is for all of it, <code>:::spacing letters=-2</code> ... <code>:::</code> for a section. Letters go to 5, words to 10. The Letters and Words buttons write it for you</li>
      <li><code>:::columns 2</code>, <code>:::box Title</code>, <code>:::setup</code>, <code>:::reward</code>, <code>:::note</code> ... closed by <code>:::</code></li>
      <li><code>:::table Title | N | H | L</code> one row per line, cells split by <code>|</code>; an indented line continues the last cell; <code>&lt;br&gt;</code> breaks a line</li>
      <li><code>:::art name.jpg 85</code> art 85 mm tall: across the page at page level, as wide as the column inside <code>:::columns</code>; add <code>wide</code> to span all columns; <code>![alt](name.jpg)</code> image in the text; names come from storybook or set images. Clicking a thumbnail on an art or cover line swaps its image</li>
      {#if shelf.kind === 'journal'}
        <li><code>:::entry name</code> ... <code>:::</code> one journal entry. Write entries in any order; each gets a random number and the printed journal is sorted by number, so neighbours don't give the story away. Pages fill up on their own. A name made of digits keeps that number. Reshuffle deals all numbers again</li>
        <li><code>[[name]]</code> prints an entry's number; <code>:::choices</code> one choice per line, <code>text -> name</code>. Text outside entries (cover, how to use) comes first</li>
        <li><code>:::keywords</code> one keyword per line, closed by <code>:::</code>; printed as a keyword sheet with check boxes after the entries. <code>{'{{Keyword}}'}</code> anywhere prints it (also in linked storybooks and cards); <code>:::gain Keyword</code> prints a "Gain the keyword" line</li>
      {:else}
        <li><code>[[name]]</code> prints the number of an entry in the linked journal (pick it above the preview); <code>:::choices</code> one choice per line, <code>text -> name</code>. <code>:::section name</code> ... <code>:::</code> still works for paragraphs inside the storybook. <code>{'{{Keyword}}'}</code> prints a keyword from the journal's <code>:::keywords</code> list</li>
      {/if}
      <li><code>&lt;&lt;Corvin Ashe&gt;&gt;</code> names a card from the card set picked under "Cards" above the preview (Auto: the set linked to the same journal). Prints as the plain name; in the preview, hover shows the card and a click opens it to edit. <code>&lt;&lt;Name|story bane&gt;&gt;</code> picks one when cards of different types share a name. The Cards list above the pages shows which named cards aren't made yet, with Create</li>
      <li>Typing <code>[[</code>, <code>{'{{'}</code> or <code>&lt;&lt;</code> opens a list to pick from: arrows and Enter, Esc closes it, Ctrl+Space opens it again</li>
      <li><code>**bold**</code>, <code>*italic*</code>, <code>[ ]</code> check box, <code>- </code> list</li>
    </ul>
  </details>
</div>

<style>
  .editor { display: flex; flex-direction: column; height: 100%; gap: 8px; }
  .snippets { display: flex; flex-wrap: wrap; gap: 6px; }
  .snippets button { font-size: 12px; padding: 3px 8px; }
  .images { display: flex; gap: 6px; align-items: center; overflow-x: auto; min-height: 50px; padding-bottom: 2px; }
  .images .add { font-size: 12px; padding: 3px 8px; flex: none; }
  .images .hint { margin: 0; }
  .thumb { position: relative; flex: none; }
  .thumb .pick { padding: 0; width: 64px; height: 46px; overflow: hidden; display: block; }
  .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .thumb .x {
    position: absolute;
    top: -4px;
    right: -4px;
    width: 18px;
    height: 18px;
    padding: 0;
    font-size: 11px;
    line-height: 1;
    border-radius: 50%;
    display: none;
  }
  .thumb:hover .x { display: block; }
  .code { position: relative; flex: 1; min-height: 0; }
  textarea, .backdrop {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    font-family: ui-monospace, monospace;
    font-size: 13px;
    line-height: 1.5;
    padding: 10px 12px;
    tab-size: 2;
    white-space: pre-wrap;
    overflow-wrap: break-word;
    word-break: normal;
    overflow-y: scroll;
    border: 1px solid var(--line-strong);
    letter-spacing: normal;
  }
  .backdrop { overflow-x: hidden; background: var(--bg); color: var(--text); pointer-events: none; scrollbar-color: transparent transparent; }
  textarea { resize: none; background: transparent; color: transparent; caret-color: var(--text); }
  textarea::selection { background: color-mix(in srgb, var(--accent) 25%, transparent); color: transparent; }
  .backdrop :global(.hl-dir) { color: var(--hl-dir); }
  .backdrop :global(.hl-d1) { color: var(--hl-d1); }
  .backdrop :global(.hl-d2) { color: var(--hl-d2); }
  .backdrop :global(.hl-bad) { color: var(--hl-bad); }
  .backdrop :global([data-label])::after { content: attr(data-label); position: absolute; margin-left: 12px; white-space: nowrap; font: italic 11px/19.5px 'Fira Sans', sans-serif; color: var(--hl-label); user-select: none; }
  .backdrop :global(.hl-arg) { color: var(--hl-arg); }
  .backdrop :global(.hl-break) { color: var(--hl-break); }
  .backdrop :global(.hl-h) { color: var(--hl-h); }
  .backdrop :global(.hl-h1) { color: var(--hl-h); }
  .backdrop :global(.hl-ref) { color: var(--hl-ref); }
  .backdrop :global(.hl-kw) { color: var(--hl-kw); }
  .backdrop :global(.hl-card) { color: var(--hl-card); }
  .backdrop :global(.hl-img) { color: var(--hl-img); }
  .backdrop :global(.hl-b) { color: var(--hl-b); }
  .backdrop :global(.hl-i) { color: var(--hl-i); }
  .backdrop :global(.hl-tag), .backdrop :global(.hl-pipe), .backdrop :global(.hl-arrow), .backdrop :global(.hl-box) { color: var(--hl-tag); }
  textarea.dragging { border-color: var(--accent); outline: 2px dashed var(--accent); }
  details { color: var(--muted); font-size: 12px; }
  .help-link { margin-left: 8px; padding: 0 6px; font-size: 11px; }
  details ul { margin: 6px 0 0; padding-left: 18px; }
  details li { margin-bottom: 3px; }
  code { color: var(--text); }
</style>
