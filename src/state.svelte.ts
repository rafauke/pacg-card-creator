import { del, get, set, setMany } from './io/appStorage'
import { tick } from 'svelte'
import type { Card, Project, Settings } from './types'
import { blankCard, newId } from './cards'
import { emptyProject } from './io/project'
import type { Edition } from './cardTypes'
import { importedCard } from './edition'
import { templateFor, templateIdIn } from './templates'
import { NewerVersionError } from './io/formatVersion'
import { DEFAULT_SET_NAME, DEMO_SET_MARK, DEMO_SET_NAME, SetStore, type SetMeta } from './io/sets'
import { SAMPLE_CARDS, upgradeSampleCards } from './samples'
import { readFileDataUrl } from './io/download'
import { formatBytes, prepareImages, resizeSummary } from './io/images'
import { imageLibrary } from './io/imageLibrary'
import { protectAfterEdit } from './io/storageProtection'
import { moveToIndex, sortCards, SORT_MODES, type SortMode } from './order'
import { importCards, withFreeIds } from './io/importCards'
import { KIND_NOUN, duplicateCharacter, groupMembers, isLinkable, linkCharactersByName, linkKind, linkUnlinkedDemoCharacters } from './characterLink'
import { EMBER_CROWN_CARDS } from './demoSet'
import { FIRST_EDITION_DEMO_MARK, FIRST_EDITION_DEMO_NAME, firstEditionDemoCards } from './firstEditionDemo'
import { clearBack } from './cardBack'
import { customTypeId, getTypeDef, isKnownType, resolveTypeId, useCustomTypes, type CustomType } from './cardTypes'
import { askConfirm } from './ask.svelte'
import { askDeleteUnreadable } from './askUnreadable'
import { SET_JSON } from './io/setFile'
import { plural } from './plural'
import { snapshotProject } from './projectSnapshot.svelte'
import { bringTranslations, copyTexts, emptyTranslation, LANGUAGES_ENABLED, ORIGINAL_LANGUAGE, sameCards, wordKey, type Translation, type Translations } from './translation'
import { addTraits, cleanTraitName, listTraits, mergeTraitNotes, renameInDictionary, renameOnCard, traitKey } from './traits'

const store = new SetStore({ get, set, del, setMany }, newId, imageLibrary)

export interface PickedCards {
  label: string
  ids: string[]
}

export const app = $state<{ project: Project; selectedId: string | null; status: string; setId: string; sets: SetMeta[]; picked: PickedCards | null; language: string }>({
  project: emptyProject(DEFAULT_SET_NAME),
  selectedId: null,
  status: '',
  setId: '',
  sets: [],
  picked: null,
  language: '',
})

export function currentTranslation(): Translation | undefined {
  return LANGUAGES_ENABLED ? app.project.translations[app.language] : undefined
}

function knownLanguage(name: string): string | undefined {
  return [ORIGINAL_LANGUAGE, ...Object.keys(app.project.translations)].find((l) => wordKey(l) === wordKey(name))
}

export function pickLanguage(name: string) {
  app.language = name === ORIGINAL_LANGUAGE ? '' : name
}

export function addLanguage(name: string) {
  const known = knownLanguage(name)
  if (!known) app.project.translations[name] = emptyTranslation()
  pickLanguage(known ?? name)
}

export function renameLanguage(from: string, to: string) {
  const known = knownLanguage(to)
  if (known && known !== from) {
    setStatus(`"${known}" is already in this set`)
    return
  }
  app.project.translations = Object.fromEntries(Object.entries(app.project.translations).map(([name, t]) => [name === from ? to : name, t]))
  app.language = to
}

export async function removeLanguage(name: string) {
  const setId = app.setId
  const confirmed = await askConfirm({
    title: `Remove ${name} from "${app.project.name}"?`,
    text: 'This deletes everything translated into it. The English cards stay.',
    permanent: true,
    confirmLabel: 'Remove language',
  })
  if (!confirmed || setId !== app.setId) return
  delete app.project.translations[name]
  app.language = ''
}

export function pickCards(label: string, ids: string[]) {
  app.picked = { label, ids }
  const first = app.project.cards.find((c) => ids.includes(c.id))
  if (first) app.selectedId = first.id
}

useCustomTypes(() => app.project.settings.customTypes ?? [])

export function setEdition(): Edition {
  return templateFor(app.project.settings.template).edition
}

export function editionOfSet(set: SetMeta): Edition {
  return set.id === app.setId ? setEdition() : templateFor(set.template ?? '').edition
}

export function selectedCard(): Card | undefined {
  return app.project.cards.find((c) => c.id === app.selectedId)
}

export function setStatus(msg: string) {
  app.status = msg
}

export function addCard(card: Card = blankCard()) {
  app.project.cards.push(card)
  app.picked = null
  app.selectedId = card.id
}

function copyTranslations(ids: [string, string][]) {
  const translations = $state.snapshot(app.project.translations)
  copyTexts(translations, ids)
  app.project.translations = translations
}

export function duplicateCard(id: string) {
  const i = app.project.cards.findIndex((c) => c.id === id)
  if (i < 0) return
  const copy = { ...$state.snapshot(app.project.cards[i]), id: newId() }
  if (!copy.character) copy.name += ' (copy)'
  app.project.cards.splice(i + 1, 0, copy)
  copyTranslations([[id, copy.id]])
  app.picked = null
  app.selectedId = copy.id
}

export function duplicateCharacterOf(groupId: string) {
  const { cards, copies } = duplicateCharacter($state.snapshot(app.project.cards) as Card[], groupId, newId)
  if (!copies.length) return
  const members = cards.filter((c) => c.character === groupId && isLinkable(c))
  copyTranslations(members.map((c, i) => [c.id, copies[i].id]))
  app.project.cards = cards
  app.picked = null
  app.selectedId = copies[0].id
  const noun = KIND_NOUN[linkKind(copies[0]) ?? 'character']
  setStatus(`Duplicated the ${noun} as "${copies[0].name}": ${copies.length} cards, starting at card ${cards.indexOf(copies[0]) + 1}`)
}

export async function deleteCharacter(groupId: string) {
  const members = app.project.cards.filter((c) => c.character === groupId && isLinkable(c))
  if (!members.length) return
  const name = groupMembers(members, groupId)[0].name
  const noun = KIND_NOUN[linkKind(members[0]) ?? 'character']
  const setId = app.setId
  const confirmed = await askConfirm({
    title: `Delete the ${noun} "${name}"?`,
    text: `This deletes ${plural(members.length, 'linked card')}.`,
    permanent: true,
    confirmLabel: `Delete ${noun}`,
  })
  if (!confirmed || setId !== app.setId) return
  const first = app.project.cards.indexOf(members[0])
  const gone = new Set(members.map((c) => c.id))
  app.project.cards = app.project.cards.filter((c) => !gone.has(c.id))
  app.selectedId = app.project.cards[Math.min(first, app.project.cards.length - 1)]?.id ?? null
  setStatus(`Deleted the ${noun} "${name}" (${members.length} cards)`)
}

export function removeCard(id: string) {
  const i = app.project.cards.findIndex((c) => c.id === id)
  if (i < 0) return
  app.project.cards.splice(i, 1)
  clearBack(app.project.cards, id)
  const next = app.project.cards[Math.min(i, app.project.cards.length - 1)]
  app.selectedId = next?.id ?? null
}

export function moveCard(id: string, delta: number) {
  const i = app.project.cards.findIndex((c) => c.id === id)
  if (i < 0) return
  moveCardTo(id, i + delta)
}

export function moveCardTo(id: string, index: number) {
  const i = app.project.cards.findIndex((c) => c.id === id)
  if (i < 0) return
  app.project.cards = moveToIndex(app.project.cards, i, index)
}

export function sortSetCards(mode: SortMode) {
  app.project.cards = sortCards(app.project.cards, mode)
  setStatus(`Sorted: ${SORT_MODES.find((m) => m.id === mode)?.label.toLowerCase()}`)
}

export function replaceCards(read: Card[], append: boolean, translations: Translations = {}) {
  app.picked = null
  const { cards, ids } = withFreeIds(read, append ? app.project.cards.map((c) => c.id) : [], newId)
  if (append) app.project.translations = bringTranslations($state.snapshot(app.project.translations), translations, read, ids).translations
  else if (Object.keys(translations).length) app.project.translations = translations
  else copyTranslations(sameCards($state.snapshot(app.project.cards) as Card[], cards))
  app.project.cards = append ? [...app.project.cards, ...cards] : cards
  app.selectedId = cards[0]?.id ?? app.project.cards[0]?.id ?? null
}

export function rememberTraits(text: string | string[]) {
  const names = addTraits([], [text].flat().join(';'), listTraits(app.project.traits, app.project.cards))
  app.project.traits = mergeTraitNotes(app.project.traits, names.map((name) => ({ name, note: '' })))
}

export function setTraitNote(name: string, note: string) {
  rememberTraits(name)
  const entry = app.project.traits.find((t) => traitKey(t.name) === traitKey(name))
  if (entry) entry.note = note
}

export async function renameTrait(from: string, to: string): Promise<boolean> {
  const name = cleanTraitName(to)
  if (!name) return false
  const setId = app.setId
  const existing = listTraits(app.project.traits, app.project.cards).find((t) => traitKey(t.name) === traitKey(name) && traitKey(t.name) !== traitKey(from))
  if (existing) {
    const confirmed = await askConfirm({
      title: `Merge "${from}" into "${existing.name}"?`,
      text: `Cards with "${from}" get "${existing.name}" instead. Both notes are kept.`,
      permanent: true,
      confirmLabel: 'Merge',
    })
    if (!confirmed || setId !== app.setId) return false
  }
  const target = existing?.name ?? name
  for (const card of app.project.cards) card.traits = renameOnCard(card.traits, from, target)
  app.project.traits = renameInDictionary(app.project.traits, from, target)
  setStatus(existing ? `Merged the trait "${from}" into "${target}"` : `Renamed the trait "${from}" to "${target}"`)
  return true
}

export async function deleteTrait(name: string) {
  const key = traitKey(name)
  const setId = app.setId
  const entry = listTraits(app.project.traits, app.project.cards).find((t) => traitKey(t.name) === key)
  if (!entry) return
  if (entry.cards || entry.note.trim()) {
    const confirmed = await askConfirm({
      title: `Delete the trait "${entry.name}"?`,
      text: entry.cards ? `This removes it from ${plural(entry.cards, 'card')}${entry.note.trim() ? ' and deletes its note' : ''}.` : 'This deletes its note.',
      permanent: true,
      confirmLabel: 'Delete trait',
    })
    if (!confirmed || setId !== app.setId) return
  }
  for (const card of app.project.cards) {
    if (card.traits.some((t) => traitKey(t) === key)) card.traits = card.traits.filter((t) => traitKey(t) !== key)
  }
  app.project.traits = app.project.traits.filter((t) => traitKey(t.name) !== key)
  setStatus(`Deleted the trait "${entry.name}"`)
}

export function mergeSettings(s: Partial<Settings>) {
  app.project.settings = { ...app.project.settings, ...s }
}

function sampleCards(): Card[] {
  return linkCharactersByName(SAMPLE_CARDS.map((c) => ({ ...structuredClone(c), id: newId() })), newId)
}

export function demoProject(): Project {
  const project = emptyProject(DEMO_SET_NAME)
  return { ...project, settings: { ...project.settings, setName: DEMO_SET_MARK }, cards: sampleCards() }
}

const nameOfSet = (id: string) => app.sets.find((m) => m.id === id)?.name ?? DEFAULT_SET_NAME

async function openSet(id: string): Promise<boolean> {
  const name = nameOfSet(id)
  let project: Project | null
  try {
    project = await store.open(id)
  } catch (error) {
    if (!(error instanceof NewerVersionError)) throw error
    setStatus(`Could not open the set "${name}": it was saved by a newer version of the app. Reload the page to update. The set is still saved, unchanged.`)
    return false
  }
  if (!project) {
    setStatus(`Could not open the set "${name}". It's still saved, unchanged.`)
    return false
  }
  app.project = project
  app.picked = null
  app.setId = id
  app.selectedId = project.cards[0]?.id ?? null
  await store.setCurrent(id)
  const upgraded = upgradeSampleCards(app.project.cards, [...SAMPLE_CARDS, ...EMBER_CROWN_CARDS])
  if (upgraded) app.status = `Updated ${upgraded} outdated sample card field(s) to the current wording`
  const linked = linkUnlinkedDemoCharacters(app.project.cards, [...SAMPLE_CARDS, ...EMBER_CROWN_CARDS], newId)
  if (linked) app.status = `Linked ${linked} demo character(s) and alt role(s): their cards now edit together`
  return true
}

export async function openFirstReadable(ids: string[], current: string | undefined, open: (id: string) => Promise<boolean>, addNew: () => Promise<unknown>, openName: () => string) {
  const order = ids.filter((id) => id === current).concat(ids.filter((id) => id !== current))
  let failed = ''
  for (const id of order) {
    if (await open(id)) {
      if (failed) setStatus(`${failed} Opened "${openName()}" instead.`)
      return
    }
    failed ||= app.status
  }
  await addNew()
  if (failed) setStatus(`${failed} Opened "${openName()}" instead.`)
}

function openFirstReadableSet(current: string | undefined, fallback: Project) {
  return openFirstReadable(app.sets.map((m) => m.id), current, openSet, () => addSet(fallback), () => app.project.name)
}

async function addSet(project: Project) {
  await flushSave()
  const id = newId()
  app.sets = await store.save(id, project)
  await openSet(id)
}

export async function loadPersisted(firstRunSets: () => Promise<Project[]> = async () => [demoProject()]) {
  try {
    await store.migrateLegacy()
    if (!(await store.list()).length) {
      const [first] = await store.seedFirstRun(await firstRunSets())
      app.sets = await store.list()
      if (first) {
        await openSet(first)
        return
      }
    }
    const demoId = await store.seedDemoOnce(demoProject())
    app.sets = await store.list()
    if (!app.sets.length) {
      await addSet(emptyProject(DEFAULT_SET_NAME))
      return
    }
    if (demoId) setStatus(`Added the set "${DEMO_SET_NAME}" with ${SAMPLE_CARDS.length} sample cards`)
    await openFirstReadableSet(await store.current(), emptyProject(DEFAULT_SET_NAME))
  } catch {
    app.project = demoProject()
    app.selectedId = app.project.cards[0]?.id ?? null
    setStatus('Browser storage unavailable; changes will not be saved')
  }
}

export async function switchSet(id: string) {
  if (id === app.setId) return
  await flushSave()
  if (await openSet(id)) setStatus(`Opened set "${app.project.name}"`)
  else await offerToDeleteSet(id)
}

async function offerToDeleteSet(id: string) {
  if (await store.isNewer(id)) return
  const name = nameOfSet(id)
  if (!(await askDeleteUnreadable({ noun: 'set', name, jsonName: SET_JSON, readRaw: () => store.raw(id) }))) return
  app.sets = await store.remove(id)
  setStatus(`Deleted set "${name}"`)
}

export async function openCardInSet(id: string, cardId: string, add?: Card): Promise<boolean> {
  if (id !== app.setId) {
    await flushSave()
    if (!(await openSet(id))) return false
  }
  if (add) app.project.cards.push(add)
  app.picked = null
  if (app.project.cards.some((c) => c.id === cardId)) app.selectedId = cardId
  return true
}

export async function createSet(name: string, edition: Edition, template = app.project.settings.template) {
  const settings = { ...$state.snapshot(app.project.settings), template: templateIdIn(edition, template), customTypes: [] }
  if (edition === '1e') settings.journalId = ''
  await addSet(emptyProject(name, settings))
  setStatus(`Created set "${name}"`)
}

export function firstEditionDemoProject(): Project {
  const project = emptyProject(FIRST_EDITION_DEMO_NAME)
  return { ...project, settings: { ...project.settings, template: templateIdIn('1e', ''), setName: FIRST_EDITION_DEMO_MARK }, cards: firstEditionDemoCards(newId) }
}

export async function addFirstEditionDemo() {
  await addSet(firstEditionDemoProject())
  setStatus(`Added the set "${FIRST_EDITION_DEMO_NAME}" with ${app.project.cards.length} sample cards`)
}

export async function restoreDemoSet() {
  await addSet(demoProject())
  setStatus(`Added the set "${DEMO_SET_NAME}" with ${SAMPLE_CARDS.length} sample cards`)
}

export async function createSetFrom(project: Project) {
  await addSet(project)
  protectAfterEdit()
  setStatus(`Opened "${project.name}" as a new set (${project.cards.length} cards)`)
}

export function loadOtherSet(id: string): Promise<Project | null> {
  return store.open(id).catch(() => null)
}

export function importFromSet(from: Project, cardIds: string[]) {
  const source = $state.snapshot(from) as Project
  const wanted = new Set(cardIds)
  const picked = source.cards.filter((c) => wanted.has(c.id)).map((c) => importedCard(c, setEdition()))
  if (!picked.length) return
  const { cards, images, ids } = importCards(picked, source.images, app.project.images, newId)
  const known = new Set((app.project.settings.customTypes ?? []).map((t) => t.id))
  const needed = (source.settings.customTypes ?? []).filter((t) => !known.has(t.id) && picked.some((c) => c.type === t.id))
  if (needed.length) app.project.settings.customTypes = [...(app.project.settings.customTypes ?? []), ...needed]
  const brought = bringTranslations($state.snapshot(app.project.translations), source.translations, picked, ids)
  app.project.translations = brought.translations
  Object.assign(app.project.images, images)
  app.picked = null
  app.project.cards.push(...cards)
  const used = new Set(cards.flatMap((c) => c.traits.map(traitKey)))
  app.project.traits = mergeTraitNotes(app.project.traits, source.traits.filter((t) => used.has(traitKey(t.name))))
  app.selectedId = cards[0].id
  const art = Object.keys(images).length
  setStatus(`Copied ${cards.length} card(s) from "${source.name}"${art ? ` with ${art} image(s)` : ''}${brought.languages.length ? `, translated to ${brought.languages.join(', ')}` : ''}${needed.length ? `, with the type${needed.length > 1 ? 's' : ''} ${needed.map((t) => t.label).join(', ')}` : ''}`)
}

export function renameSet(name: string) {
  app.project.name = name
  app.sets = app.sets.map((m) => (m.id === app.setId ? { ...m, name } : m))
}

export async function deleteCurrentSet() {
  const name = app.project.name
  cancelPendingSave()
  app.sets = await store.remove(app.setId)
  await openFirstReadableSet(undefined, emptyProject(DEFAULT_SET_NAME, app.project.settings))
  setStatus(`Deleted set "${name}"`)
}

let saveTimer: ReturnType<typeof setTimeout> | undefined
let pendingSave: (() => Promise<void>) | undefined

function cancelPendingSave() {
  clearTimeout(saveTimer)
  pendingSave = undefined
}

export async function flushSave() {
  const run = pendingSave
  cancelPendingSave()
  if (run) await run()
}

export function startAutosave() {
  let watchedId = ''
  $effect.root(() => {
    $effect(() => {
      const snap = snapshotProject(app.project)
      const id = app.setId
      if (!id) return
      if (id === watchedId) protectAfterEdit()
      watchedId = id
      cancelPendingSave()
      const run = async () => {
        try {
          const list = await store.save(id, snap)
          if (id === app.setId) app.sets = list
        } catch {
          setStatus('Autosave failed (storage full?)')
        }
      }
      pendingSave = run
      saveTimer = setTimeout(() => {
        pendingSave = undefined
        run()
      }, 400)
    })
  })
}

export async function storeImages(images: Record<string, string>, library = imageLibrary): Promise<Record<string, string>> {
  try {
    return await library.put(images)
  } catch {
    setStatus('Could not save the images (storage full?)')
    return images
  }
}

export async function prepareAndStore(sources: [string, () => Promise<string>][], maxPx = app.project.settings.maxImagePx, library = imageLibrary) {
  const images: Record<string, string> = {}
  const resized: string[] = []
  const failed: string[] = []
  for (const [name, read] of sources) {
    if (sources.length > 1) setStatus(`Preparing image ${Object.keys(images).length + 1} of ${sources.length}...`)
    const prepared = await prepareImages({ [name]: await read() }, maxPx)
    Object.assign(images, await storeImages(prepared.images, library))
    resized.push(...prepared.resized)
    failed.push(...prepared.failed)
  }
  return { images, resized, failed }
}

export async function addLibraryImages(files: Iterable<File>): Promise<string[]> {
  const { images, resized, failed } = await prepareAndStore([...files].map((f) => [f.name, () => readFileDataUrl(f)]))
  Object.assign(app.project.images, images)
  const summary = resizeSummary(resized, failed)
  const names = Object.keys(images)
  setStatus(`Added ${names.length} image(s)${summary ? `; ${summary}` : ''}`)
  return names
}

async function librarySize(images: Record<string, string>): Promise<number> {
  let total = 0
  for (const src of Object.values(images)) total += await imageLibrary.size(src)
  return total
}

export async function releaseImages(released: string[]) {
  await flushSave()
  await store.releaseImages(released)
}

export async function shrinkSetImages() {
  const setId = app.setId
  const current = $state.snapshot(app.project.images)
  const before = await librarySize(current)
  const { images, resized, failed } = await prepareAndStore(Object.entries(current).map(([name, src]) => [name, async () => (await imageLibrary.dataUrl(src)) || src]))
  if (setId !== app.setId) return
  Object.assign(app.project.images, images)
  const after = await librarySize(images)
  const summary = resizeSummary(resized, failed)
  setStatus(resized.length ? `Images ${formatBytes(before)} -> ${formatBytes(after)}; ${summary}` : `Nothing to shrink (${formatBytes(before)} of images)${failed.length ? `; ${summary}` : ''}`)
  await tick()
  await releaseImages(Object.values(current))
}

export function addCustomType(label: string, color: string, layout: CustomType['layout']): string | null {
  const id = customTypeId(label)
  if (!label.trim() || isKnownType(label) || isKnownType(id)) return null
  app.project.settings.customTypes = [...(app.project.settings.customTypes ?? []), { id, label: label.trim(), color, layout }]
  return id
}

export function deleteCustomType(id: string): boolean {
  if (app.project.cards.some((c) => getTypeDef(c.type).id === id)) return false
  app.project.settings.customTypes = (app.project.settings.customTypes ?? []).filter((t) => t.id !== id)
  return true
}

export function renameCustomType(id: string, label: string): boolean {
  const type = app.project.settings.customTypes?.find((t) => t.id === id)
  if (!type || !label.trim() || (isKnownType(label) && resolveTypeId(label) !== id)) return false
  type.label = label.trim()
  return true
}

export function copyCustomTypes(types: CustomType[]): { copied: string[]; skipped: string[] } {
  const copied: string[] = []
  const skipped: string[] = []
  for (const type of types) {
    if (isKnownType(type.id) || isKnownType(type.label)) skipped.push(type.label)
    else {
      app.project.settings.customTypes = [...(app.project.settings.customTypes ?? []), { ...type }]
      copied.push(type.label)
    }
  }
  return { copied, skipped }
}
