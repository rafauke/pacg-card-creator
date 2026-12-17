import { tick } from 'svelte'
import { caretBox, type CaretBox } from './caretPosition'
import { MAX_SHOWN, REF_BRACKETS, findTrigger, matchSuggestions, refText, type RefKind, type Suggestion, type SuggestionSources } from './match'

export const SUGGEST_LIST_ID = 'ref-suggestions'

interface SuggestBox {
  kind: RefKind
  query: string
  shown: Suggestion[]
  total: number
  empty: string
  active: number
  at: CaretBox
}

export const suggest = $state<{ box: SuggestBox | null }>({ box: null })

let field: HTMLTextAreaElement | null = null
let dismissedAt = -1
const sourcesOf = new WeakMap<HTMLTextAreaElement, () => SuggestionSources>()

export const optionId = (i: number) => `${SUGGEST_LIST_ID}-${i}`

function describe() {
  if (!field) return
  if (suggest.box) field.setAttribute('aria-controls', SUGGEST_LIST_ID)
  else field.removeAttribute('aria-controls')
  if (suggest.box?.shown.length) field.setAttribute('aria-activedescendant', optionId(suggest.box.active))
  else field.removeAttribute('aria-activedescendant')
}

export function closeSuggestions() {
  if (!suggest.box) return
  suggest.box = null
  describe()
}

function isVisible(area: HTMLTextAreaElement, at: CaretBox): boolean {
  const view = area.getBoundingClientRect()
  return at.bottom >= view.top && at.top <= view.bottom
}

function scrollToCaret(area: HTMLTextAreaElement) {
  const at = caretBox(area, area.selectionStart)
  if (!isVisible(area, at)) area.scrollTop += at.top - area.getBoundingClientRect().top - area.clientHeight / 2
}

function refresh(area: HTMLTextAreaElement) {
  const trigger = area.selectionStart === area.selectionEnd ? findTrigger(area.value, area.selectionStart) : null
  if (!trigger) {
    dismissedAt = -1
    return closeSuggestions()
  }
  const source = sourcesOf.get(area)?.()[trigger.kind]
  if (!source || trigger.start === dismissedAt) return closeSuggestions()
  dismissedAt = -1
  const { items, empty } = source()
  const matches = matchSuggestions(items, trigger.query)
  const at = caretBox(area, trigger.start)
  if (!isVisible(area, at)) return closeSuggestions()
  const same = suggest.box && field === area && suggest.box.kind === trigger.kind && suggest.box.query === trigger.query.trim()
  const active = same ? suggest.box!.active : 0
  field = area
  suggest.box = { kind: trigger.kind, query: trigger.query.trim(), shown: matches.slice(0, MAX_SHOWN), total: matches.length, empty: items.length ? '' : empty, active, at }
  describe()
}

export function followText() {
  if (suggest.box && field) refresh(field)
}

function typeText(area: HTMLTextAreaElement, from: number, to: number, text: string) {
  area.focus()
  area.setSelectionRange(from, to)
  if (document.execCommand('insertText', false, text)) return
  area.setRangeText(text, from, to, 'end')
  area.dispatchEvent(new Event('input', { bubbles: true }))
}

export function pickSuggestion(i: number) {
  const item = suggest.box?.shown[i]
  const trigger = field && findTrigger(field.value, field.selectionStart)
  if (!item || !field || !trigger) return
  typeText(field, trigger.start, trigger.end, refText(trigger.kind, item.insert))
  closeSuggestions()
}

export function startRef(area: HTMLTextAreaElement, kind: RefKind) {
  const { selectionStart: from, selectionEnd: to } = area
  const selected = area.value.slice(from, to).trim()
  const name = /[[\]{}<>\n]/.test(selected) ? '' : selected
  typeText(area, from, name ? to : from, refText(kind, name))
  const caret = from + REF_BRACKETS[kind][0].length + name.length
  area.setSelectionRange(caret, caret)
  scrollToCaret(area)
  dismissedAt = -1
  refresh(area)
}

function move(step: number) {
  const { box } = suggest
  if (!box) return
  box.active = (box.active + step + box.shown.length) % box.shown.length
  describe()
  tick().then(() => document.getElementById(optionId(box.active))?.scrollIntoView({ block: 'nearest' }))
}

export function suggestRefs(area: HTMLTextAreaElement, sources: () => SuggestionSources) {
  sourcesOf.set(area, sources)
  area.setAttribute('aria-autocomplete', 'list')
  const listening = new AbortController()
  const { signal } = listening
  const isOpen = () => !!suggest.box && field === area

  area.addEventListener('input', () => refresh(area), { signal })
  area.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || e.altKey || e.shiftKey || e.metaKey) return
      if (e.ctrlKey) {
        if (e.code !== 'Space') return
        e.preventDefault()
        dismissedAt = -1
        scrollToCaret(area)
        return refresh(area)
      }
      if (!isOpen()) return
      if (e.key === 'Escape') {
        dismissedAt = findTrigger(area.value, area.selectionStart)?.start ?? -1
        closeSuggestions()
      } else if (!suggest.box!.shown.length) return
      else if (e.key === 'ArrowDown') move(1)
      else if (e.key === 'ArrowUp') move(-1)
      else if (e.key === 'Enter' || e.key === 'Tab') pickSuggestion(suggest.box!.active)
      else return
      e.preventDefault()
      e.stopPropagation()
    },
    { signal },
  )
  area.addEventListener('keyup', (e) => isOpen() && /^(ArrowLeft|ArrowRight|Home|End|PageUp|PageDown)$/.test(e.key) && refresh(area), { signal })
  for (const type of ['click', 'blur']) area.addEventListener(type, () => isOpen() && closeSuggestions(), { signal })

  return {
    update: (next: () => SuggestionSources) => void sourcesOf.set(area, next),
    destroy: () => {
      listening.abort()
      if (field !== area) return
      closeSuggestions()
      field = null
    },
  }
}
