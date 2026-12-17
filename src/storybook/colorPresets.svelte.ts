import { askConfirm, askText } from '../ask.svelte'
import { parsePresets, sameName, withPreset, type StoryColorKey, type StoryColorPreset } from './colors'

const PRESETS_KEY = 'pacg-color-presets'

function load(): StoryColorPreset[] {
  return parsePresets(localStorage.getItem(PRESETS_KEY))
}

export const ownPresets = $state<{ list: StoryColorPreset[] }>({ list: load() })

function store(list: StoryColorPreset[]) {
  localStorage.setItem(PRESETS_KEY, JSON.stringify(list))
  ownPresets.list = list
}

export async function saveOwnPreset(colors: Record<StoryColorKey, string>) {
  const name = await askText({ title: 'Save these colors as a preset', label: 'Preset name', value: '', confirmLabel: 'Save preset' })
  if (!name) return
  const existing = load().find((p) => sameName(p.name, name))
  if (existing) {
    const replace = await askConfirm({
      title: `Replace the preset "${existing.name}"?`,
      text: 'You already have a preset with this name. Storybooks and journals that use its colors stay as they are.',
      confirmLabel: 'Replace preset',
    })
    if (!replace) return
  }
  store(withPreset(load(), { name, colors }))
}

export async function deleteOwnPreset(preset: StoryColorPreset) {
  const confirmed = await askConfirm({
    title: `Delete the preset "${preset.name}"?`,
    text: 'Storybooks and journals that use its colors stay as they are.',
    permanent: true,
    confirmLabel: 'Delete preset',
  })
  if (confirmed) store(load().filter((p) => !sameName(p.name, preset.name)))
}
