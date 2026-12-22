<script lang="ts">
  import { addFirstEditionDemo, addLanguage, addLibraryImages, app, releaseImages, storeImages, shrinkSetImages, createSet, createSetFrom, currentTranslation, deleteCurrentSet, editionOfSet, pickLanguage, removeLanguage, renameLanguage, renameSet, replaceCards, setEdition, restoreDemoSet, setStatus, switchSet } from '../state.svelte'
  import { parseCsv, cardsToCsv } from '../io/csv'
  import { emptyProject, parseProjectJson } from '../io/project'
  import { mergeCustomTypes, type Edition } from '../cardTypes'
  import { cardsForEdition } from '../edition'
  import { templateFor, templateIdIn } from '../templates'
  import { DEFAULT_SETTINGS } from '../types'
  import { isZip, setFromZip, setToZip } from '../io/setFile'
  import { prepareImages, resizeSummary } from '../io/images'
  import { countingReader } from '../io/imageLibrary'
  import { tick } from 'svelte'
  import { downloadBlob, downloadText } from '../io/download'
  import { SAMPLE_CARDS } from '../samples'
  import { addEmberCrownSet, journal, setJournal, setMode, storybook, ui } from '../storybook/state.svelte'
  import StorybookToolbar from './StorybookToolbar.svelte'
  import AboutDialog from './AboutDialog.svelte'
  import WhatsNewDialog from './WhatsNewDialog.svelte'
  import MenuButton from './MenuButton.svelte'
  import BackupMenu from './BackupMenu.svelte'
  import TraitsDialog from './TraitsDialog.svelte'
  import CustomTypesDialog from './CustomTypesDialog.svelte'
  import NewSetDialog from './NewSetDialog.svelte'
  import OverviewDialog from './OverviewDialog.svelte'
  import TranslationDialog from './TranslationDialog.svelte'
  import TranslationCheckDialog from './TranslationCheckDialog.svelte'
  import { LANGUAGES_ENABLED, ORIGINAL_LANGUAGE } from '../translation'
  import { mergeTraitNotes } from '../traits'
  import { versionLabel } from '../buildInfo'
  import { whatsNew } from '../whatsNew.svelte'
  import { openHelpFor } from '../help/help.svelte'
  import { askReset } from '../askReset'
  import { askConfirm, askText } from '../ask.svelte'
  import { plural } from '../plural'
  import { setTheme, theme, THEME_CHOICES, type ThemeChoice } from '../theme.svelte'
  import GolarionDate from './GolarionDate.svelte'

  let fileInput: HTMLInputElement
  let imageInput: HTMLInputElement
  let setFileInput: HTMLInputElement
  let append = false
  let about: AboutDialog
  let changes: WhatsNewDialog
  let traitsDialog: TraitsDialog
  let typesDialog: CustomTypesDialog
  let newSetDialog: NewSetDialog
  let overviewDialog: OverviewDialog
  let translationDialog: TranslationDialog
  let checkDialog: TranslationCheckDialog

  const language = $derived(currentTranslation() ? app.language : ORIGINAL_LANGUAGE)

  function pickCardFiles(add: boolean) {
    append = add
    fileInput.click()
  }

  async function importFiles(files: FileList | null) {
    if (!files?.length) return
    const edition = setEdition()
    for (const file of files) {
      const text = await file.text()
      try {
        if (file.name.toLowerCase().endsWith('.csv')) {
          const { cards: parsed, errors } = parseCsv(text)
          const cards = cardsForEdition(parsed, edition)
          replaceCards(cards, append)
          setStatus(`Imported ${cards.length} cards from ${file.name}${errors.length ? ` (${errors.length} warnings: ${errors[0]})` : ''}`)
        } else {
          const { cards: parsed, settings, images, traits, translations } = parseProjectJson(text)
          const cards = cardsForEdition(parsed, edition, settings && templateFor(settings.template).edition)
          if (settings) app.project.settings = { ...settings, customTypes: append ? mergeCustomTypes(app.project.settings.customTypes, settings.customTypes) : settings.customTypes }
          const prepared = await prepareImages(images, app.project.settings.maxImagePx)
          const stored = await storeImages(prepared.images)
          app.project.images = { ...app.project.images, ...stored }
          app.project.traits = mergeTraitNotes(app.project.traits, traits)
          replaceCards(cards, append, translations)
          const summary = resizeSummary(prepared.resized, prepared.failed)
          setStatus(`Imported ${cards.length} cards from ${file.name}${summary ? `; ${summary}` : ''}`)
        }
      } catch (e) {
        setStatus(`Import failed for ${file.name}: ${(e as Error).message}`)
      }
    }
    fileInput.value = ''
  }

  async function addImages(files: FileList | null) {
    if (!files?.length) return
    await addLibraryImages([...files])
    imageInput.value = ''
  }

  function fileSlug(name: string) {
    return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pacg-set'
  }

  function exportCsv() {
    downloadText(cardsToCsv($state.snapshot(app.project.cards), Object.keys(app.project.translations).length > 0), `${fileSlug(app.project.name)}.csv`, 'text/csv')
  }

  async function exportSet() {
    const linked = setJournal()
    const name = fileSlug(app.project.name)
    const images = countingReader()
    try {
      const bytes = await setToZip($state.snapshot(app.project) as typeof app.project, linked ? $state.snapshot(linked) : null, images.read)
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/zip' }), `${name}.zip`)
      if (images.missing) setStatus(`Saved the set file without ${plural(images.missing, 'image')}: not found in the browser's storage`)
    } catch (e) {
      setStatus(`Could not save the set file: ${(e as Error).message}`)
    }
  }

  async function newLanguage() {
    const id = app.setId
    const name = await askText({ title: 'Add a language', label: 'Language', value: '', confirmLabel: 'Add' })
    if (name && id === app.setId) addLanguage(name)
  }

  async function changeLanguageName() {
    const [id, from] = [app.setId, app.language]
    const name = await askText({ title: 'Rename language', label: 'Language', value: from, confirmLabel: 'Rename' })
    if (name && id === app.setId) renameLanguage(from, name)
  }

  async function rename() {
    const id = app.setId
    const name = await askText({ title: 'Rename set', label: 'Name', value: app.project.name, confirmLabel: 'Rename' })
    if (name && id === app.setId) renameSet(name)
  }

  async function removeSet() {
    const id = app.setId
    const confirmed = await askConfirm({
      title: `Delete the set "${app.project.name}"?`,
      text: `This deletes its ${plural(app.project.cards.length, 'card')} and all its images.`,
      permanent: true,
      note: 'Save the set file first if you want a copy.',
      confirmLabel: 'Delete set',
    })
    if (confirmed && id === app.setId) await deleteCurrentSet()
  }

  async function openSetFile(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    try {
      const parsed = isZip(file) ? await setFromZip(file) : parseProjectJson(await file.text())
      const name = parsed.name ?? file.name.replace(/\.(json|zip)$/i, '')
      const settings = { ...(parsed.settings ?? app.project.settings) }
      const bundled = (parsed as { journal?: Parameters<typeof journal.saveCopy>[0] }).journal
      if (bundled) settings.journalId = await journal.saveOrReuse(bundled)
      else if (!journal.list.some((m) => m.id === settings.journalId)) settings.journalId = ''
      const { images, resized, failed } = await prepareImages(parsed.images, settings.maxImagePx)
      await createSetFrom({ ...emptyProject(name, settings), cards: parsed.cards, images, traits: parsed.traits, translations: parsed.translations ?? {} })
      const summary = resizeSummary(resized, failed)
      if (summary) setStatus(`${app.status}; ${summary}`)
    } catch (e) {
      setStatus(`Could not open ${file.name}: ${(e as Error).message}`)
    }
    setFileInput.value = ''
  }

  function template() {
    downloadText(cardsToCsv(SAMPLE_CARDS), 'cards-template.csv', 'text/csv')
  }



  async function clearAll() {
    const id = app.setId
    const confirmed = await askConfirm({
      title: `Clear the set "${app.project.name}"?`,
      text: 'This removes all its cards, images and settings.',
      permanent: true,
      confirmLabel: 'Clear set',
    })
    if (!confirmed || id !== app.setId) return
    const images = Object.values(app.project.images)
    app.project = emptyProject(app.project.name, { ...DEFAULT_SETTINGS, template: templateIdIn(setEdition(), DEFAULT_SETTINGS.template) })
    app.selectedId = null
    await tick()
    await releaseImages(images)
  }
</script>

<header>
  <div class="brand">
    <strong>PACG Card Creator</strong>
    {#if whatsNew.unseen}
      <button class="version updated" onclick={() => about.open()} title="About this app; there's something new">{versionLabel}<span class="dot" aria-label="updated"></span></button>
    {:else}
      <button class="version" onclick={() => about.open()} title="About this app">{versionLabel}</button>
    {/if}
  </div>
  <div class="nav">
    <div class="tabs">
      <button class:on={ui.mode === 'cards'} onclick={() => setMode('cards')}>Cards</button>
      <button class:on={ui.mode === 'storybook'} onclick={() => setMode('storybook')}>Storybook</button>
      <button class:on={ui.mode === 'journal'} onclick={() => setMode('journal')}>Journal</button>
    </div>
    <BackupMenu />
    <button class="destructive" onclick={askReset} title="Deletes everything and brings back the demo content; asks first">Reset</button>
    {#if ui.mode === 'cards' && ui.returnTo}
      <button onclick={() => history.back()}>&larr; Back to {ui.returnTo}</button>
    {/if}
  </div>
  <div class="aside">
    <GolarionDate />
    <button onclick={() => openHelpFor(ui.mode)} title="How to use the app">Help</button>
    <label class="theme" title="Auto follows your system's light or dark mode">Theme
      <select value={theme.choice} onchange={(e) => setTheme(e.currentTarget.value as ThemeChoice)}>
        {#each THEME_CHOICES as c (c.id)}<option value={c.id}>{c.label}</option>{/each}
      </select>
    </label>
  </div>
  {#if ui.mode !== 'cards'}
    {#key ui.mode}
      <StorybookToolbar shelf={ui.mode === 'journal' ? journal : storybook} />
    {/key}
  {:else}
    <div class="work-bar">
      <span class="caption">Set</span>
      <MenuButton
        label={app.project.name}
        name="Set: {app.project.name}, {setEdition().toUpperCase()}"
        choices={app.sets.map((s) => ({ id: s.id, label: s.name, note: plural(s.cards, 'card'), edition: editionOfSet(s) }))}
        value={app.setId}
        onpick={switchSet}
        groups={[
          [
            { label: 'New set...', run: () => newSetDialog.open() },
          ],
          [
            { label: 'Add generic demo', run: restoreDemoSet },
            { label: 'Add Ember Crown demo', run: addEmberCrownSet },
            { label: 'Add first edition demo', run: addFirstEditionDemo },
          ],
        ]}
      />
      {#if LANGUAGES_ENABLED}
        <span class="caption">Language</span>
        <MenuButton
          label={language}
          name="Language: {language}"
          choices={[ORIGINAL_LANGUAGE, ...Object.keys(app.project.translations)].map((l) => ({ id: l, label: l, note: l === ORIGINAL_LANGUAGE ? 'original' : '' }))}
          value={language}
          onpick={pickLanguage}
          groups={[
            [{ label: 'Add language', run: newLanguage }],
            ...(currentTranslation()
              ? [[
                  { label: `Rename ${language}`, run: changeLanguageName },
                  { label: `Remove ${language}`, danger: true, run: () => removeLanguage(app.language) },
                ]]
              : []),
          ]}
        />
        {#if currentTranslation()}<button title="Traits, skills and frame words in {language}" onclick={() => translationDialog.open()}>Words</button>{/if}
        {#if Object.keys(app.project.translations).length}<button title="What's missing in each language" onclick={() => checkDialog.open()}>Check translations</button>{/if}
      {/if}
      <button onclick={() => overviewDialog.open()}>Overview</button>
      <button onclick={() => traitsDialog.open()}>Traits</button>
      {#if templateFor(app.project.settings.template).ownTypes || app.project.settings.customTypes?.length}<button title="Your own card types for this set" onclick={() => typesDialog.open()}>Types</button>{/if}
      <MenuButton
        label="Import"
        groups={[
          [
            { label: 'Add cards', note: 'CSV / JSON', run: () => pickCardFiles(true) },
            { label: 'Replace all cards', note: 'CSV / JSON', run: () => pickCardFiles(false) },
            { label: 'Add images', run: () => imageInput.click() },
          ],
          [{ label: 'Set file', note: 'as a new set', run: () => setFileInput.click() }],
          [{ label: 'Download CSV template', run: template }],
        ]}
      />
      <MenuButton
        label="Save"
        groups={[
          [
            { label: 'Set file', note: 'full backup', run: exportSet },
            { label: 'CSV', note: 'cards only', run: exportCsv },
          ],
        ]}
      />
      <MenuButton
        label="..."
        name="More set actions"
        arrow={false}
        groups={[
          [
            { label: 'Rename set', run: rename },
            { label: 'Shrink images', run: shrinkSetImages },
          ],
          [
            { label: 'Clear set', danger: true, run: clearAll },
            { label: 'Delete set', danger: true, run: removeSet },
          ],
        ]}
      />
    </div>
  {/if}
  <input bind:this={fileInput} type="file" accept=".csv,.json,text/csv,application/json" multiple hidden onchange={(e) => importFiles(e.currentTarget.files)} />
  <input bind:this={setFileInput} type="file" accept=".zip,.json,application/zip,application/json" hidden onchange={(e) => openSetFile(e.currentTarget.files)} />
  <input bind:this={imageInput} type="file" accept="image/*" multiple hidden onchange={(e) => addImages(e.currentTarget.files)} />
  <AboutDialog bind:this={about} onWhatsNew={() => changes.open()} />
  <WhatsNewDialog bind:this={changes} />
  <TraitsDialog bind:this={traitsDialog} />
  <CustomTypesDialog bind:this={typesDialog} />
  <NewSetDialog bind:this={newSetDialog} />
  <OverviewDialog bind:this={overviewDialog} />
  <TranslationDialog bind:this={translationDialog} />
  <TranslationCheckDialog bind:this={checkDialog} />
</header>

<style>
  header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px 18px;
    padding: 9px 14px 11px;
    position: relative;
    z-index: 5;
    color: #fff;
    background: var(--band);
  }
  header::after {
    content: '';
    position: absolute;
    inset: calc(100% - 1px) 0 auto;
    height: 7px;
    background: linear-gradient(var(--band-dark), var(--band-edge));
    clip-path: polygon(0 0, 100% 0, 100% 100%, 62% 55%, 30% 60%, 0 25%);
    pointer-events: none;
  }
  strong { font-family: var(--title-font); font-weight: 600; font-size: 20px; }
  .brand { display: flex; align-items: baseline; gap: 8px; }
  .version { padding: 2px 6px; font-size: 13px; }
  .version.updated { display: inline-flex; align-items: center; gap: 5px; }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: #ffd34d; }
  .nav { display: flex; gap: 10px; margin-right: auto; min-width: 0; }
  .theme { display: flex; align-items: center; gap: 6px; margin: 0; }
  .theme select { width: auto; }
  .aside { flex: 1 1 0; display: flex; justify-content: flex-end; gap: 10px; min-width: 0; }
  .tabs { display: flex; }
  .tabs button { border-radius: 0; }
  .tabs button:first-child { border-radius: 2px 0 0 2px; }
  .tabs button:last-child { border-radius: 0 2px 2px 0; border-left: none; }
  header button { white-space: nowrap; }
</style>
