import type { Card, Project } from './types'

const cardCopies = new WeakMap<Card, () => Card>()

function trackCopy(card: Card): () => Card {
  let read!: () => Card
  $effect.root(() => {
    const copy = $derived($state.snapshot(card) as Card)
    read = () => copy
  })
  return read
}

function copyCard(card: Card): Card {
  let read = cardCopies.get(card)
  if (!read) {
    read = trackCopy(card)
    cardCopies.set(card, read)
  }
  return read()
}

export function snapshotProject(project: Project): Project {
  const { cards, ...rest } = project
  return { ...($state.snapshot(rest) as Omit<Project, 'cards'>), cards: cards.map(copyCard) }
}
