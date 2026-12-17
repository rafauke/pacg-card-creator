<script lang="ts">
  import type { Edition } from '../cardTypes'

  let { edition }: { edition: Edition } = $props()

  const hint = $derived(`This set is meant to be used with the ${edition === '1e' ? 'first' : 'second'} edition of PACG`)
</script>

<span class="edition" role="img" title={hint} aria-label={hint}>{edition.toUpperCase()}</span>

<style>
  .edition {
    flex: none;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin-block: -3px;
    border: 1px solid var(--badge-line, var(--line-strong));
    border-radius: 3px;
    color: var(--badge-text, var(--muted));
    font-family: 'Fira Sans', system-ui, sans-serif;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
  }
</style>
