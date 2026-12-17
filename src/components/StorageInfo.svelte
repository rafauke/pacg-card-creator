<script lang="ts">
  import { formatBytes } from '../io/images'
  import { askForProtection, storageStatus, type StorageStatus } from '../io/storageProtection'

  let status = $state<StorageStatus | null>(null)
  let refused = $state(false)

  export async function refresh() {
    refused = false
    status = await storageStatus()
  }

  async function protect() {
    const granted = await askForProtection()
    status = await storageStatus()
    refused = !granted
  }
</script>

{#if status}
  <div class="storage">
    <p>
      {#if status.usedBytes !== null}Your work takes up about {formatBytes(status.usedBytes)}.{/if}
      {#if status.protection === 'on'}
        The browser will keep it even if your disk gets full.
      {:else if status.protection === 'off'}
        The browser may delete it if your disk gets full.
      {:else}
        This browser doesn't say if it keeps it when your disk gets full.
      {/if}
    </p>
    {#if status.protection === 'off'}
      <button onclick={protect}>Ask the browser to keep it</button>
    {/if}
    <p role="status">{#if refused}The browser said no. Save your files to keep a copy, and try again after using the app for a while.{/if}</p>
  </div>
{/if}

<style>
  .storage { margin: 14px 0; }
  p { margin: 0 0 6px; }
  p:empty { display: none; }
</style>
