<script lang="ts">
  import AskDialog from './AskDialog.svelte'
  import BackupMenu from './BackupMenu.svelte'
  import { askReset } from '../askReset'
  import { app } from '../state.svelte'
</script>

<section class="app-panel">
  <h1>The app couldn't start</h1>
  <p>Your work is still saved in this browser. Try reloading the page first.</p>
  <p>If that doesn't help, make a backup, then reset the app. A reset deletes all your sets, storybooks and journals.</p>
  <div class="actions">
    <button onclick={() => location.reload()}>Reload</button>
    <BackupMenu />
    <button class="destructive" onclick={askReset}>Reset</button>
  </div>
  {#if app.status}<p role="status">{app.status}</p>{/if}
</section>
<AskDialog />

<style>
  section { max-width: 480px; margin: 15vh auto 0; padding: 24px; }
  h1 { margin: 0 0 12px; font-size: 22px; }
  .actions { display: flex; gap: 8px; margin-top: 20px; }
</style>
