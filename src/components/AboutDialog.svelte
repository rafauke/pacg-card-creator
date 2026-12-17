<script lang="ts">
  import { buildInfo, formatBuildDate, fullVersion } from '../buildInfo'
  import CommunityUseNotice from './CommunityUseNotice.svelte'
  import StorageInfo from './StorageInfo.svelte'
  import { whatsNew } from '../whatsNew.svelte'

  let { onWhatsNew }: { onWhatsNew: () => void } = $props()

  let dialog: HTMLDialogElement
  let storageInfo: StorageInfo

  export function open() {
    dialog.showModal()
    storageInfo.refresh()
  }

  async function copyVersion() {
    await navigator.clipboard.writeText(`PACG Card Creator ${fullVersion} (built ${formatBuildDate(buildInfo.builtAt)})`)
  }
</script>

<dialog bind:this={dialog} aria-labelledby="about-title" onclick={(e) => e.target === dialog && dialog.close()}>
  <h1 id="about-title">PACG Card Creator</h1>
  <p>A fan-made tool for making your own Pathfinder Adventure Card Game cards, storybooks and journals.</p>
  <p>Made for the PACG community by rafauke.</p>
  <dl>
    <dt>Version</dt>
    <dd>{buildInfo.version}</dd>
    <dt>Commit</dt>
    <dd><code>{buildInfo.commit}</code></dd>
    <dt>Built</dt>
    <dd>{formatBuildDate(buildInfo.builtAt)}</dd>
    <dt>License</dt>
    <dd>MIT</dd>
    <dt>Source</dt>
    <dd><a href="https://github.com/rafauke/pacg-card-creator" target="_blank" rel="noreferrer">github.com/rafauke/pacg-card-creator</a></dd>
  </dl>
  <p class="note">Everything you make is stored in this browser only. Clearing site data deletes it, and another browser or device won't see it. Save set files and storybook zips to keep a copy.</p>
  <StorageInfo bind:this={storageInfo} />
  <CommunityUseNotice />
  <div class="actions">
    <button class:updated={whatsNew.unseen} onclick={() => { dialog.close(); onWhatsNew() }}>What's new{#if whatsNew.unseen}<span class="dot" aria-label="new"></span>{/if}</button>
    <button onclick={copyVersion}>Copy version</button>
    <button class="primary" onclick={() => dialog.close()}>Close</button>
  </div>
</dialog>

<style>
  dialog { width: min(520px, 92vw); }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 14px; font-size: 14px; margin: 14px 0; }
  dt { color: var(--muted); }
  dd { margin: 0; }
  dd a { color: inherit; }
  .note { color: var(--muted); }
  .updated { display: inline-flex; align-items: center; gap: 6px; border-color: var(--accent); }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); }
</style>
