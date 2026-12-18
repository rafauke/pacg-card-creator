import { describe, expect, it } from 'vitest'
import { HELP_TOPICS } from '../src/help/topics'
import { existsSync } from 'node:fs'
import { cardAnatomy } from '../src/help/figures'
import { helpFiles, llmsFullTxt, llmsTxt, sitemapXml, staticTopicHtml, topicMarkdown, topicSummary } from '../src/help/page'
import { parseProjectJson } from '../src/io/project'
import { plainText } from '../src/help/search'

describe('static help pages', () => {
  const files = helpFiles(HELP_TOPICS, () => ({ width: 10, height: 20 }))
  const pages = Object.values(files).join('\n')

  it('has an index and a page per topic, each listed on the index', () => {
    expect(Object.keys(files)).toEqual(['help/index.html', ...HELP_TOPICS.map((t) => `help/${t.id}/index.html`)])
    for (const topic of HELP_TOPICS) expect(files['help/index.html']).toContain(`<a href="/help/${topic.id}/">`)
  })

  it('links topics to pages that exist', () => {
    const paths = new Set(HELP_TOPICS.map((t) => `/help/${t.id}/`))
    const targets = [...pages.matchAll(/href="(\/help\/[^"#]+)"/g)].map((m) => m[1])
    expect(targets.filter((path) => !paths.has(path))).toEqual([])
    expect(pages).not.toContain('data-topic')
  })

  it('marks the open topic in the sidebar and links the next one', () => {
    const page = files['help/card-basics/index.html']
    expect(page).toContain('<a href="/help/card-basics/" aria-current="page">Card fields</a>')
    expect(page.match(/aria-current="page"/g)).toHaveLength(1)
    const next = HELP_TOPICS[HELP_TOPICS.findIndex((t) => t.id === 'card-basics') + 1]
    expect(page).toContain(`<a class="next" href="/help/${next.id}/"><small>Next</small>${next.title}</a>`)
  })

  it('gives every topic page its own title and description', () => {
    const page = files['help/card-traits/index.html']
    expect(page).toContain('<title>Traits - PACG Card Creator help</title>')
    expect(page).toContain(`<meta name="description" content="${topicSummary(HELP_TOPICS.find((t) => t.id === 'card-traits')!)}" />`)
    for (const topic of HELP_TOPICS) expect(topicSummary(topic).length).toBeLessThanOrEqual(160)
  })

  it('sends old /help/#topic links to the topic page', () => {
    expect(files['help/index.html']).toMatch(/location\.replace\('\/help\/' \+ id \+ '\/'\)/)
  })

  it('drops parts that only work inside the app', () => {
    expect(pages).not.toContain('data-app-only')
    expect(pages).not.toContain('<button')
    expect(staticTopicHtml('<p>Keep</p>\n<p data-app-only>Or <button>this</button></p>\n<p>Also</p>')).toBe('<p>Keep</p>\n<p>Also</p>')
  })

  it('sizes screenshots and loads them lazily', () => {
    expect(files['help/card-basics/index.html']).toContain('<img src="/help/img/anatomy-weapon-2e.png" width="10" height="20" loading="lazy"')
  })

  it('has every screenshot the topics show', () => {
    const shots = [...HELP_TOPICS.map((t) => t.html).join('').matchAll(/<img src="\/help\/img\/([^"]+)"/g)].map((m) => m[1])
    expect(shots.length).toBeGreaterThan(0)
    for (const name of shots) expect(existsSync(`public/help/img/${name}`), name).toBe(true)
  })

  it('points the card anatomy callouts at spots on the card', () => {
    const figure = cardAnatomy()
    expect(figure.match(/class="callout (left|right)"/g)).toHaveLength(8)
    const spots = [...figure.matchAll(/class="leader (?:left|right)" style="top:([\d.]+)%;(?:left:0;width|left):([\d.]+)%/g)].map((m) => [Number(m[1]), Number(m[2])])
    expect(spots).toHaveLength(8)
    for (const value of spots.flat()) {
      expect(value).toBeGreaterThan(0)
      expect(value).toBeLessThan(100)
    }
  })

  it('lists every topic page in llms.txt and the sitemap', () => {
    const text = llmsTxt(HELP_TOPICS)
    const sitemap = sitemapXml(HELP_TOPICS)
    for (const topic of HELP_TOPICS) {
      expect(text).toContain(`- [${topic.title}](https://editor.pacg.fans/help/${topic.id}/): `)
      expect(sitemap).toContain(`<loc>https://editor.pacg.fans/help/${topic.id}/</loc>`)
    }
  })

  describe('llms-full.txt', () => {
    const full = llmsFullTxt(HELP_TOPICS)

    it('has every topic as a heading with its web link, and no HTML left', () => {
      for (const topic of HELP_TOPICS) {
        expect(full).toContain(`### ${topic.title}\n\nOn the web: https://editor.pacg.fans/help/${topic.id}/`)
      }
      expect(full.replace(/<br>/g, '').replace(/`[^`\n]*`/g, '').replace(/```[\s\S]*?```/g, '')).not.toMatch(/<\/?[a-z]+[ >]/)
      expect(full).not.toContain('Reset the app...')
    })

    it('keeps the JSON sample as a code block that still imports', () => {
      const markdown = topicMarkdown(HELP_TOPICS.find((t) => t.id === 'card-file-format')!.html)
      const sample = markdown.match(/```\n([\s\S]*?)\n```/)![1]
      expect(parseProjectJson(sample).cards.map((c) => c.name)).toEqual(['Longsword', 'Goblin Raider'])
    })

    it('converts lists, tables, tips, links and code', () => {
      const html = `<p>See <a data-topic="backup">Backup</a> and <strong>Save</strong>.</p>
<ul><li>One <code>a|b</code></li><li>Two</li></ul>
<table><tr><th>Key</th><th>What</th></tr><tr><td><code>x</code><br><small>JSON: <code>y</code></small></td><td>A | B</td></tr></table>
<p class="tip">Tip &amp; more</p>
<pre>line &lt;1&gt;
line 2</pre>`
      expect(topicMarkdown(html)).toBe(`See [Backup](https://editor.pacg.fans/help/backup/) and **Save**.

- One \`a|b\`
- Two

| Key | What |
| --- | --- |
| \`x\`<br>JSON: \`y\` | A \\| B |

> Tip & more

\`\`\`
line <1>
line 2
\`\`\``)
    })
  })

  it('links llms-full.txt from llms.txt', () => {
    expect(llmsTxt(HELP_TOPICS)).toContain('https://editor.pacg.fans/llms-full.txt')
  })
})

describe('help search', () => {
  it('does not show the card anatomy numbers in snippets', () => {
    expect(plainText(cardAnatomy())).not.toMatch(/\d/)
  })
})
