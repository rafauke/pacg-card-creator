import { app, openCardInSet, selectedCard } from './state.svelte'
import { journal, setMode, storybook, ui } from './storybook/state.svelte'
import { formatRoute, isBigMove, parseRoute, type Route } from './route'

let applying = false

function currentRoute(): Route {
  if (ui.mode === 'cards') {
    const card = selectedCard()
    return { mode: 'cards', set: app.setId ? { id: app.setId, name: app.project.name } : undefined, card: card && { id: card.id, name: card.name } }
  }
  const shelf = ui.mode === 'journal' ? journal : storybook
  return { mode: ui.mode, book: shelf.id ? { id: shelf.id, name: shelf.book.name } : undefined }
}

async function applyRoute(route: Route) {
  applying = true
  try {
    if (route.mode === 'cards') {
      const setId = route.set?.id
      if (setId && app.sets.some((m) => m.id === setId)) await openCardInSet(setId, route.card?.id ?? '')
    } else {
      const shelf = route.mode === 'journal' ? journal : storybook
      const bookId = route.book?.id
      if (bookId && shelf.list.some((m) => m.id === bookId)) await shelf.switchTo(bookId)
    }
    setMode(route.mode)
  } finally {
    applying = false
  }
  history.replaceState(history.state, '', formatRoute(currentRoute()))
}

export async function startRouter() {
  const initial = parseRoute(location.hash)
  if (initial) await applyRoute(initial)
  else history.replaceState(null, '', formatRoute(currentRoute()))
  ui.returnTo = history.state?.returnTo

  window.addEventListener('popstate', async (e) => {
    ui.returnTo = e.state?.returnTo
    const route = parseRoute(location.hash)
    if (route) await applyRoute(route)
  })

  $effect.root(() => {
    $effect(() => {
      const route = currentRoute()
      if (applying) return
      const hash = formatRoute(route)
      if (hash === location.hash) return
      if (isBigMove(parseRoute(location.hash), route)) {
        ui.returnTo = ui.pendingReturn
        ui.pendingReturn = undefined
        history.pushState(ui.returnTo ? { returnTo: $state.snapshot(ui.returnTo) } : null, '', hash)
      } else {
        history.replaceState(history.state, '', hash)
      }
    })
  })
}
