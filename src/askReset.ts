import { askConfirm } from './ask.svelte'
import { plural } from './plural'
import { resetApp } from './reset'
import { app } from './state.svelte'
import { journal, storybook } from './storybook/state.svelte'

export async function askReset() {
  const confirmed = await askConfirm({
    title: 'Reset the app?',
    text: 'This deletes everything the app has saved in this browser and brings back the demo content:',
    items: [plural(app.sets.length, 'card set'), plural(storybook.list.length, 'storybook'), plural(journal.list.length, 'journal'), 'all their images and settings'],
    permanent: true,
    note: 'Make a backup first: Backup > Back up everything puts it all in one file.',
    checkbox: "I've backed up everything I want to keep.",
    confirmLabel: 'Delete everything and reset',
  })
  if (confirmed) resetApp()
}
