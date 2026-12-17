import { askConfirm } from './ask.svelte'
import { get, keys, replaceEverything } from './io/appStorage'
import { backupFromZip, backupToZip, replacePreferences, type Backup } from './io/backup'
import { downloadBlob } from './io/download'
import { plural } from './plural'
import { app, flushSave, setStatus } from './state.svelte'
import { journal, storybook } from './storybook/state.svelte'

const RESTORED_FLAG = 'pacg-restored'

const dayOf = (date: Date) => date.toLocaleDateString('sv-SE')

export async function backUpEverything() {
  try {
    setStatus('Making the backup...')
    for (const flush of [flushSave, () => storybook.flushSave(), () => journal.flushSave()]) await flush()
    const now = new Date()
    const zip = await backupToZip({ get, keys }, localStorage, now)
    downloadBlob(await zip.generateAsync({ type: 'blob' }), `pacg-backup-${dayOf(now)}.zip`)
    setStatus(`Backed up ${plural(app.sets.length, 'card set')}, ${plural(storybook.list.length, 'storybook')} and ${plural(journal.list.length, 'journal')}`)
  } catch (e) {
    setStatus(`Could not make the backup: ${(e as Error).message}`)
  }
}

function askRestore({ savedAt, counts }: Backup): Promise<boolean> {
  return askConfirm({
    title: `Restore the backup from ${savedAt ? dayOf(new Date(savedAt)) : 'this file'}?`,
    text: 'Everything in this browser is replaced with what is in the backup:',
    items: [plural(counts.sets, 'card set'), plural(counts.storybooks, 'storybook'), plural(counts.journals, 'journal')],
    permanent: true,
    note: `You have ${plural(app.sets.length, 'card set')}, ${plural(storybook.list.length, 'storybook')} and ${plural(journal.list.length, 'journal')} here now. If you need them, cancel and back them up first.`,
    confirmLabel: 'Replace everything',
  })
}

export async function restoreBackup(file: File) {
  try {
    setStatus('Reading the backup...')
    const backup = await backupFromZip(file)
    setStatus('')
    if (!(await askRestore(backup))) return
    setStatus('Restoring the backup...')
    await replaceEverything(backup.records, () => {
      replacePreferences(localStorage, backup.preferences)
      sessionStorage.setItem(RESTORED_FLAG, '1')
      history.replaceState(null, '', location.pathname)
      location.reload()
    })
  } catch (e) {
    setStatus(`Could not restore ${file.name}: ${(e as Error).message}. Nothing was changed.`)
  }
}

export function reportRestored() {
  if (!sessionStorage.getItem(RESTORED_FLAG)) return
  sessionStorage.removeItem(RESTORED_FLAG)
  if (!app.status) setStatus('Restored the backup')
}
