import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'
import StartFailed from './components/StartFailed.svelte'
import { setStatus, startAutosave } from './state.svelte'
import { loadAll, startBookAutosave } from './storybook/state.svelte'
import { startRouter } from './router.svelte'
import { finishPendingReset } from './reset'
import { reportRestored } from './backupActions'

const root = document.getElementById('root')!

async function start() {
  const reset = await finishPendingReset()
  await loadAll()
  if (reset === 'done') setStatus('App reset to the demo content')
  if (reset === 'failed') setStatus('Reset failed: could not clear the browser storage')
  reportRestored()
  startAutosave()
  startBookAutosave()
  await startRouter()
  mount(App, { target: root })
}

try {
  await start()
} catch (error) {
  console.error(error)
  root.replaceChildren()
  mount(StartFailed, { target: root })
}
