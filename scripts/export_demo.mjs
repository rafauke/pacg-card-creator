import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const out = 'examples/ember-crown-demo.zip'
const cardsOut = 'examples/ember-crown-cards.zip'
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const sample = await server.ssrLoadModule('/src/storybook/sample.ts')
  const { entryNames, numberEntries } = await server.ssrLoadModule('/src/storybook/journal.ts')
  const { storybookToZip, DEFAULT_STORYBOOK_SETTINGS } = await server.ssrLoadModule('/src/storybook/file.ts')
  const { setToZip } = await server.ssrLoadModule('/src/io/setFile.ts')
  const { emptyProject } = await server.ssrLoadModule('/src/io/project.ts')
  const demo = await server.ssrLoadModule('/src/demoSet.ts')
  let seed = 20261214
  const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  const settings = { ...DEFAULT_STORYBOOK_SETTINGS }
  const journal = { name: sample.SAMPLE_JOURNAL_NAME, markdown: sample.SAMPLE_JOURNAL, images: {}, settings, numbers: numberEntries(entryNames(sample.SAMPLE_JOURNAL), {}, rng) }
  const book = { name: sample.SAMPLE_STORYBOOK_NAME, markdown: sample.SAMPLE_STORYBOOK, images: {}, settings }
  await writeFile(out, await storybookToZip(book, new Date('2026-12-14T00:00:00Z'), 'storybook', journal))
  let n = 0
  const project = emptyProject(demo.EMBER_CROWN_SET_NAME)
  project.settings = { ...project.settings, setName: demo.EMBER_CROWN_SET_MARK }
  project.cards = demo.emberCrownCards(() => `card${++n}`)
  await writeFile(cardsOut, await setToZip(project, journal))
  const samples = await server.ssrLoadModule('/src/samples.ts')
  const { cardsToCsv } = await server.ssrLoadModule('/src/io/csv.ts')
  const { blankCard } = await server.ssrLoadModule('/src/cards.ts')
  const blank = blankCard()
  const sameAsBlank = (k, v) => JSON.stringify(v) === JSON.stringify(blank[k])
  const compact = samples.SAMPLE_CARDS.map((c) =>
    Object.fromEntries(Object.entries(c).filter(([k, v]) => k !== 'id' && k !== 'number' && (k === 'type' || k === 'level' || !sameAsBlank(k, v)))),
  )
  await writeFile('examples/cards.csv', cardsToCsv(samples.SAMPLE_CARDS) + '\n')
  await writeFile('examples/cards.json', JSON.stringify({ cards: compact }, null, 2) + '\n')
  console.log(`wrote ${out}, ${cardsOut}, examples/cards.csv and examples/cards.json`)
} finally {
  await server.close()
}
