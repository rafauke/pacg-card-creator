import { HELP_TOPICS } from './topics'

export const help = $state({ open: false, topic: HELP_TOPICS[0].id })

const NEUTRAL_GROUPS = new Set(['Getting started', 'Reference'])

export function openHelp(topic?: string) {
  if (topic && HELP_TOPICS.some((t) => t.id === topic)) help.topic = topic
  help.open = true
}

export function openHelpFor(mode: 'cards' | 'storybook' | 'journal') {
  const group = HELP_TOPICS.find((t) => t.id === help.topic)?.group ?? ''
  const onCards = group === 'Cards'
  if (!NEUTRAL_GROUPS.has(group) && onCards !== (mode === 'cards')) help.topic = mode === 'cards' ? 'card-basics' : 'editor'
  help.open = true
}
