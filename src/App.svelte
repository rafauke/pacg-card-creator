<script lang="ts">
  import Toolbar from './components/Toolbar.svelte'
  import CardList from './components/CardList.svelte'
  import CardEditor from './components/CardEditor.svelte'
  import CardPreview from './components/CardPreview.svelte'
  import ExportPanel from './components/ExportPanel.svelte'
  import StorybookEditor from './components/StorybookEditor.svelte'
  import StorybookPreview from './components/StorybookPreview.svelte'
  import WelcomeDialog from './components/WelcomeDialog.svelte'
  import HelpDialog from './components/HelpDialog.svelte'
  import AskDialog from './components/AskDialog.svelte'
  import SuggestList from './components/SuggestList.svelte'
  import TranslationForm from './components/TranslationForm.svelte'
  import { app, currentTranslation, selectedCard } from './state.svelte'
  import { exportJob } from './export/job.svelte'
  import { journal, storybook, ui } from './storybook/state.svelte'

  const card = $derived(selectedCard())
  const translation = $derived(currentTranslation())
</script>

<div class="app">
  <Toolbar />
  {#if ui.mode !== 'cards'}
    {@const shelf = ui.mode === 'journal' ? journal : storybook}
    {#key ui.mode}
      <main class="storybook">
        <section class="sb-editor"><StorybookEditor {shelf} /></section>
        <section class="sb-preview"><StorybookPreview {shelf} /></section>
      </main>
    {/key}
  {:else}
    <main>
      <aside class="list app-panel"><CardList /></aside>
      <section class="editor app-panel">
        {#if card && translation}
          <TranslationForm {card} {translation} />
        {:else if card}
          <CardEditor {card} />
        {:else}
          <h2>Edit card</h2>
          <p class="empty">No card selected. Add one or import a CSV/JSON file.</p>
        {/if}
      </section>
      <section class="right">
        {#if card}
          <CardPreview {card} />
        {/if}
        <ExportPanel />
      </section>
    </main>
  {/if}
  {#if exportJob.text || app.status}
    <footer>{exportJob.text || app.status}</footer>
  {/if}
  <WelcomeDialog />
  <HelpDialog />
  <AskDialog />
  <SuggestList />
</div>
