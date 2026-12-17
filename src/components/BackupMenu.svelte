<script lang="ts">
  import MenuButton from './MenuButton.svelte'
  import { backUpEverything, restoreBackup } from '../backupActions'

  let input: HTMLInputElement

  async function restore(files: FileList | null) {
    const file = files?.[0]
    if (file) await restoreBackup(file)
    input.value = ''
  }
</script>

<MenuButton
  label="Backup"
  groups={[
    [
      { label: 'Back up everything', note: 'one file', run: backUpEverything },
      { label: 'Restore a backup', note: 'replaces everything', run: () => input.click() },
    ],
  ]}
/>
<input bind:this={input} type="file" accept=".zip,application/zip" hidden onchange={(e) => restore(e.currentTarget.files)} />
