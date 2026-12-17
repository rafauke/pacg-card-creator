<script lang="ts">
  import MenuButton from './MenuButton.svelte'
  import { setStatus } from '../state.svelte'
  import { askConfirm, askText } from '../ask.svelte'
  import { addSampleStorybook, journal, linkedJournal, type Shelf } from '../storybook/state.svelte'
  import { parseStorybookFile, storybookFromZip, storybookToZip } from '../storybook/file'
  import { downloadBlob, downloadText, slug } from '../io/download'
  import { isZip } from '../io/setFile'
  import { countingReader } from '../io/imageLibrary'
  import { plural } from '../plural'

  let { shelf }: { shelf: Shelf } = $props()

  let importInput: HTMLInputElement

  const fileBase = () => slug(shelf.book.name || shelf.noun)

  async function importFile(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    try {
      if (!isZip(file)) {
        await shelf.addBook(parseStorybookFile(await file.text(), file.name))
        return
      }
      const bundle = await storybookFromZip(file, file.name)
      if (bundle.kind !== shelf.kind) throw new Error(`it is a ${bundle.kind}; import it in the ${bundle.kind === 'journal' ? 'Journal' : 'Storybook'} tab`)
      if (bundle.journal) bundle.book.journalId = await journal.saveOrReuse(bundle.journal)
      await shelf.addBook(bundle.book)
      if (bundle.journal) setStatus(`Opened "${bundle.book.name}" with its journal "${bundle.journal.name}"`)
    } catch (e) {
      setStatus(`Could not open ${file.name}: ${(e as Error).message}`)
    } finally {
      importInput.value = ''
    }
  }

  async function exportFile() {
    const linked = shelf.kind === 'storybook' ? linkedJournal() : null
    const name = fileBase()
    const images = countingReader()
    try {
      const bytes = await storybookToZip($state.snapshot(shelf.book), new Date(), shelf.kind, linked ? $state.snapshot(linked) : null, images.read)
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), `${name}.zip`)
      if (images.missing) setStatus(`Saved the ${shelf.noun} file without ${plural(images.missing, 'image')}: not found in the browser's storage`)
    } catch (e) {
      setStatus(`Could not save the ${shelf.noun} file: ${(e as Error).message}`)
    }
  }

  function saveMarkdown() {
    downloadText(shelf.book.markdown, `${fileBase()}.md`, 'text/markdown')
  }

  async function newBook() {
    const name = await askText({ title: `New ${shelf.noun}`, label: 'Name', value: `New ${shelf.noun}`, confirmLabel: 'Create' })
    if (name) await shelf.create(name)
  }

  async function rename() {
    const id = shelf.id
    const name = await askText({ title: `Rename ${shelf.noun}`, label: 'Name', value: shelf.book.name, confirmLabel: 'Rename' })
    if (name && id === shelf.id) shelf.rename(name)
  }

  async function remove() {
    const id = shelf.id
    const confirmed = await askConfirm({
      title: `Delete the ${shelf.noun} "${shelf.book.name}"?`,
      text: 'This deletes its text, settings and images.',
      permanent: true,
      note: 'Save the file first if you want a copy.',
      confirmLabel: `Delete ${shelf.noun}`,
    })
    if (confirmed && id === shelf.id) await shelf.deleteCurrent()
  }

  async function addSample() {
    if (shelf.kind === 'storybook') await addSampleStorybook()
    else await shelf.addBook(shelf.sample())
  }
</script>

<div class="work-bar">
  <span class="caption">{shelf.Noun}</span>
  <MenuButton
    label={shelf.book.name}
    name="{shelf.Noun}: {shelf.book.name}"
    choices={shelf.list.map((b) => ({ id: b.id, label: b.id === shelf.id ? shelf.book.name : b.name }))}
    value={shelf.id}
    onpick={(id) => shelf.pickFromMenu(id)}
    groups={[
      [
        { label: `New ${shelf.noun}`, run: newBook },
        { label: `Open ${shelf.noun} file`, note: '.zip or .md', run: () => importInput.click() },
      ],
      [{ label: 'Add sample', run: addSample }],
    ]}
  />
  <MenuButton
    label="Save"
    groups={[
      [
        { label: `${shelf.Noun} file`, note: shelf.kind === 'storybook' ? 'full backup, with its journal' : 'full backup', run: exportFile },
        { label: 'Markdown', note: 'text only', run: saveMarkdown },
      ],
    ]}
  />
  <MenuButton
    label="..."
    name="More {shelf.noun} actions"
    arrow={false}
    groups={[
      [
        { label: `Rename ${shelf.noun}`, run: rename },
        { label: `Duplicate ${shelf.noun}`, run: () => shelf.duplicate() },
      ],
      [{ label: `Delete ${shelf.noun}`, danger: true, run: remove }],
    ]}
  />
</div>
<input bind:this={importInput} type="file" accept=".zip,.json,.md,.markdown,.txt,application/zip,application/json,text/markdown,text/plain" hidden onchange={(e) => importFile(e.currentTarget.files)} />
