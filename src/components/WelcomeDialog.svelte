<script lang="ts">
  import { onMount } from 'svelte'
  import CommunityUseNotice from './CommunityUseNotice.svelte'

  const ACCEPTED_KEY = 'pacg-welcome-accepted'
  const ACCEPTED_VERSION = '2'

  let dialog: HTMLDialogElement
  let agreed = $state(false)

  const accepted = () => localStorage.getItem(ACCEPTED_KEY) === ACCEPTED_VERSION

  onMount(() => {
    if (!accepted()) dialog.showModal()
  })

  function accept() {
    localStorage.setItem(ACCEPTED_KEY, ACCEPTED_VERSION)
    dialog.close()
  }

  function keepOpenUntilAccepted() {
    if (!accepted()) dialog.showModal()
  }
</script>

<dialog bind:this={dialog} oncancel={(e) => e.preventDefault()} onclose={keepOpenUntilAccepted} aria-labelledby="welcome-title">
  <h1 id="welcome-title">Before you start</h1>
  <p>This is a fan-made tool for making your own Pathfinder Adventure Card Game cards and adventures, for personal use and for fun.</p>
  <ul>
    <li>It isn't affiliated with or endorsed by Paizo. Pathfinder is a Paizo trademark.</li>
    <li>It ships no Paizo art, logos or card text. The card frames come from the free Pathfinder Infinite blank templates, so cards made with them fall under the Pathfinder Infinite terms.</li>
    <li>It's free and comes as is, with no warranty. The code is MIT licensed.</li>
    <li>Please play nice: don't copy official cards to share or sell, don't pass your cards off as official, and only use art you're allowed to use.</li>
    <li>Everything you make stays in this browser. Nothing is uploaded.</li>
  </ul>
  <p class="demo">To get you going, the app opens with demo content: <strong>The Ember Crown</strong>, a short adventure with its cards, storybook and journal all linked together, plus two sets with a sample of every card type, one for each edition of the game. Poke around, change things, and use them as a base for your own cards and adventures. It's all yours to edit or delete.</p>
  <label class="check agree">
    <input type="checkbox" bind:checked={agreed} />
    I get it: this is a fan tool for fun, and I'll play nice.
  </label>
  <CommunityUseNotice />
  <div class="actions">
    <button class="primary" onclick={accept} disabled={!agreed}>Let's go</button>
  </div>
</dialog>

<style>
  dialog { width: min(520px, 92vw); }
  ul { padding-left: 20px; margin: 10px 0 16px; }
  li { margin-bottom: 6px; }
  .demo { margin: 0 0 16px; }
</style>
