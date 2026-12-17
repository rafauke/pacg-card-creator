<script lang="ts">
  import type { ChangelogRelease } from '../changelog'
  import { isNewRelease, markSeen } from '../whatsNew.svelte'

  let dialog: HTMLDialogElement
  let releases = $state<ChangelogRelease[] | null>(null)

  export async function open() {
    dialog.showModal()
    markSeen()
    releases ??= (await import('virtual:changelog')).default.filter((r) => r.version !== 'Unreleased' || r.sections.length)
  }
</script>

<dialog bind:this={dialog} aria-labelledby="whats-new-title" onclick={(e) => e.target === dialog && dialog.close()}>
  <h1 id="whats-new-title">What's new</h1>
  <div class="releases">
    {#if !releases}
      <p class="muted">Loading...</p>
    {:else}
      {#each releases as release (release.version)}
        <section class:new={isNewRelease(release.version)}>
          <h2>
            {release.version === 'Unreleased' ? 'Unreleased' : `v${release.version}`}
            {#if release.date}<span class="date">{release.date}</span>{/if}
            {#if isNewRelease(release.version)}<span class="badge">New</span>{/if}
          </h2>
          {#if release.title}<p class="title">{release.title}</p>{/if}
          {#each release.sections as section (section.heading)}
            <h3>{section.heading}</h3>
            <ul>
              {#each section.items as item, i (i)}
                <li>
                  {@html item.html}
                  {#if item.children.length}
                    <ul>
                      {#each item.children as child, j (j)}<li>{@html child}</li>{/each}
                    </ul>
                  {/if}
                </li>
              {/each}
            </ul>
          {/each}
        </section>
      {:else}
        <p class="muted">No releases yet.</p>
      {/each}
    {/if}
  </div>
  <div class="actions">
    <button class="primary" onclick={() => dialog.close()}>Close</button>
  </div>
</dialog>

<style>
  dialog {
    width: min(680px, 92vw);
    max-height: 85vh;
    flex-direction: column;
  }
  dialog[open] { display: flex; }
  .releases { overflow-y: auto; min-height: 0; padding-right: 6px; }
  section { padding: 10px 12px; border-left: 3px solid transparent; margin-bottom: 8px; }
  section.new { border-left-color: var(--accent); background: var(--tint); }
  h2 { font-size: 18px; margin: 0; display: flex; align-items: baseline; gap: 10px; }
  .date { font-size: 12px; font-weight: normal; color: var(--muted); }
  .badge { font-size: 11px; padding: 1px 6px; background: var(--band); color: #fff; font-weight: 600; }
  .title { margin: 2px 0 0; color: var(--muted); font-size: 13px; }
  h3 { font-size: 14px; margin: 12px 0 4px; color: var(--text); }
  ul { margin: 0; padding-left: 18px; font-size: 14px; }
  li { margin: 3px 0; }
  li ul { margin-top: 2px; color: var(--muted); }
  .muted { color: var(--muted); }
  .releases :global(code) { font-size: 12px; }
  .releases :global(a) { color: var(--accent); }
</style>
