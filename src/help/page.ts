import type { HelpTopic } from './topics'

export const SITE = 'https://editor.pacg.fans'
export const HELP_PATH = '/help/'

const APP_NAME = 'PACG Card Creator'
const DESCRIPTION =
  'Make your own 1e and 2e Pathfinder Adventure Card Game cards, storybooks and journals in your browser. Print them at home or save as PNG and PDF. Free and fan-made.'

const html = String.raw

function escape(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export type ImageSize = (src: string) => { width: number; height: number } | undefined

export function topicPath(id: string): string {
  return `${HELP_PATH}${id}/`
}

export function staticTopicHtml(topicHtml: string, imageSize: ImageSize = () => undefined): string {
  return topicHtml
    .replace(/<p data-app-only>[\s\S]*?<\/p>\s*/g, '')
    .replace(/<a data-topic="([^"]+)">/g, (_, id: string) => `<a href="${topicPath(id)}">`)
    .replace(/<img src="([^"]+)"/g, (whole, src: string) => {
      const size = imageSize(src)
      return size ? `${whole} width="${size.width}" height="${size.height}" loading="lazy"` : `${whole} loading="lazy"`
    })
}

function groupsOf(topics: HelpTopic[]): string[] {
  return [...new Set(topics.map((t) => t.group))]
}

function plainText(fragment: string): string {
  return fragment.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
}

export function topicSummary(topic: HelpTopic): string {
  if (topic.summary) return topic.summary
  let text = ''
  for (const [, paragraph] of topic.html.matchAll(/<p>([\s\S]*?)<\/p>/g)) {
    text = `${text} ${plainText(paragraph)}`.trim()
    if (text.length >= 80) break
  }
  text = text || topic.title
  return text.length > 160 ? `${text.slice(0, 157).replace(/\s+\S*$/, '')}...` : text
}

const STYLE = `
:root { color-scheme: light dark; --band: #005336; --accent: #005336; --text: #1c1a17; --muted: #5f5440; --bg: #fbf6ea; --panel: #fff; --line: #c4b38d; --tint: #dfeae1; }
@media (prefers-color-scheme: dark) { :root { --accent: #7fc4a0; --text: #e8e2d4; --muted: #b0a58e; --bg: #16130f; --panel: #211d17; --line: #4a4234; --tint: #1f3329; } }
* { box-sizing: border-box; }
body { margin: 0; font: 15px/1.6 system-ui, sans-serif; color: var(--text); background: var(--bg); }
header { background: var(--band); color: #fff; padding: 10px 20px; display: flex; gap: 18px; align-items: baseline; flex-wrap: wrap; }
header .site { margin: 0; font-size: 19px; font-weight: 700; color: #fff; text-decoration: none; }
header a { color: #fff; }
.layout { display: grid; grid-template-columns: 250px minmax(0, 1fr); max-width: 1180px; margin: 0 auto; }
.sidebar { grid-column: 1; grid-row: 1; border-right: 1px solid var(--line); padding: 16px 0 40px; position: sticky; top: 0; align-self: start; max-height: 100vh; overflow-y: auto; }
.sidebar h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); margin: 16px 20px 4px; }
.sidebar ul { list-style: none; margin: 0; padding: 0; }
.sidebar a { display: block; padding: 3px 17px; border-left: 3px solid transparent; color: var(--text); text-decoration: none; font-size: 14px; }
.sidebar a:hover { background: var(--tint); }
.sidebar a[aria-current] { border-left-color: var(--accent); background: var(--tint); color: var(--accent); font-weight: 600; }
main { grid-column: 2; padding: 16px 36px 60px; max-width: 860px; }
.crumbs { font-size: 13px; color: var(--muted); margin: 4px 0 0; }
.crumbs a { color: var(--muted); }
h1 { font-size: 30px; line-height: 1.2; margin: 6px 0 14px; }
h2 { font-size: 20px; margin: 28px 0 8px; }
h3 { font-size: 18px; margin: 26px 0 6px; color: var(--accent); }
a { color: var(--accent); }
code { font-size: 13px; background: var(--panel); padding: 0 4px; }
pre { background: var(--panel); border: 1px solid var(--line); padding: 10px 12px; overflow-x: auto; font-size: 13px; }
pre code { padding: 0; }
table { border-collapse: collapse; width: 100%; font-size: 14px; margin: 0 0 12px; }
th, td { border: 1px solid var(--line); padding: 4px 8px; text-align: left; vertical-align: top; }
th { background: var(--band); color: #fff; }
.tip { border-left: 3px solid var(--accent); padding: 6px 12px; background: var(--tint); }
figure { margin: 18px 0; }
figure img { display: block; max-width: 100%; height: auto; border: 1px solid var(--line); }
figcaption { font-size: 13px; color: var(--muted); margin-top: 6px; }
.anatomy { display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; }
.anatomy-card { width: min(100%, 380px); padding: 0 30px; flex: none; }
.anatomy-frame { position: relative; }
.anatomy-frame img { width: 100%; border: none; }
.leader { position: absolute; height: 2px; margin-top: -1px; background: #c8102e; box-shadow: 0 0 0 1px rgb(255 255 255 / 0.6); }
.leader::after { content: ''; position: absolute; top: -2px; width: 6px; height: 6px; border-radius: 50%; background: #c8102e; box-shadow: 0 0 0 1px #fff; }
.leader.left::after { right: -3px; }
.leader.right::after { left: -3px; }
.callout { position: absolute; transform: translateY(-50%); width: 24px; height: 24px; border-radius: 50%; background: #c8102e; color: #fff; border: 2px solid #fff; font: 700 12px/20px system-ui, sans-serif; text-align: center; box-shadow: 0 1px 4px rgb(0 0 0 / 0.5); }
.callout.left { left: -28px; }
.callout.right { right: -28px; }
.anatomy ol { flex: 1; min-width: 220px; margin: 0; padding-left: 26px; }
.anatomy ol li { margin: 0 0 6px; }
.anatomy figcaption { flex-basis: 100%; }
.pager { display: flex; justify-content: space-between; gap: 12px; border-top: 1px solid var(--line); margin-top: 40px; padding-top: 14px; }
.pager a { text-decoration: none; display: block; max-width: 48%; }
.pager small { display: block; color: var(--muted); }
.pager .next { text-align: right; margin-left: auto; }
.topics { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; list-style: none; padding: 0; }
.topics a { display: block; height: 100%; padding: 10px 12px; border: 1px solid var(--line); background: var(--panel); text-decoration: none; color: var(--text); }
.topics a:hover { border-color: var(--accent); }
.topics strong { display: block; color: var(--accent); }
.topics span { font-size: 13px; color: var(--muted); }
@media (max-width: 760px) {
  .layout { grid-template-columns: 1fr; }
  .sidebar, main { grid-column: 1; grid-row: auto; }
  .sidebar { position: static; max-height: none; border-right: none; border-top: 1px solid var(--line); }
  main { padding: 12px 18px 30px; }
}
`

interface PageParts {
  title: string
  description: string
  path: string
  body: string
  current?: string
  head?: string
}

function sidebar(topics: HelpTopic[], current?: string): string {
  return groupsOf(topics)
    .map((group) => html`<h2>${escape(group)}</h2><ul>${topics
      .filter((t) => t.group === group)
      .map((t) => html`<li><a href="${topicPath(t.id)}"${t.id === current ? ' aria-current="page"' : ''}>${escape(t.title)}</a></li>`)
      .join('')}</ul>`)
    .join('\n')
}

function page(topics: HelpTopic[], parts: PageParts): string {
  return html`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escape(parts.title)}</title>
<meta name="description" content="${escape(parts.description)}" />
<meta name="theme-color" content="#005336" />
<link rel="canonical" href="${SITE}${parts.path}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${escape(parts.title)}" />
<meta property="og:description" content="${escape(parts.description)}" />
<meta property="og:url" content="${SITE}${parts.path}" />
<meta property="og:image" content="${SITE}/preview.jpg" />
<style>${STYLE}</style>${parts.head ?? ''}
</head>
<body>
<header><a class="site" href="${HELP_PATH}">${APP_NAME} help</a><a href="/">Open the editor</a></header>
<div class="layout">
<main>
${parts.body}
</main>
<nav class="sidebar" aria-label="Help topics">
${sidebar(topics, parts.current)}
</nav>
</div>
</body>
</html>
`
}

export function helpIndexPage(topics: HelpTopic[]): string {
  const ids = JSON.stringify(topics.map((t) => t.id))
  const groups = groupsOf(topics)
    .map((group) => html`<h2>${escape(group)}</h2>
<ul class="topics">${topics
      .filter((t) => t.group === group)
      .map((t) => html`<li><a href="${topicPath(t.id)}"><strong>${escape(t.title)}</strong><span>${escape(topicSummary(t))}</span></a></li>`)
      .join('')}</ul>`)
    .join('\n')
  return page(topics, {
    title: `Help - ${APP_NAME}`,
    description: `How to use ${APP_NAME}: card sets, storybooks, journals, images, printing and the card file format.`,
    path: HELP_PATH,
    head: `\n<script>const id = location.hash.slice(1); if (${ids}.includes(id)) location.replace('${HELP_PATH}' + id + '/')</script>`,
    body: html`<h1>Help</h1>
<p>${DESCRIPTION} Everything runs in the browser and is saved there; nothing is uploaded.</p>
<p>The same help is under the Help button in the app.</p>
${groups}`,
  })
}

export function helpTopicPage(topics: HelpTopic[], topic: HelpTopic, imageSize?: ImageSize): string {
  const at = topics.indexOf(topic)
  const prev = topics[at - 1]
  const next = topics[at + 1]
  const pager = html`<nav class="pager" aria-label="Previous and next topic">${prev ? html`<a class="prev" href="${topicPath(prev.id)}"><small>Previous</small>${escape(prev.title)}</a>` : ''}${next ? html`<a class="next" href="${topicPath(next.id)}"><small>Next</small>${escape(next.title)}</a>` : ''}</nav>`
  return page(topics, {
    title: `${topic.title} - ${APP_NAME} help`,
    description: topicSummary(topic),
    path: topicPath(topic.id),
    current: topic.id,
    body: html`<p class="crumbs"><a href="${HELP_PATH}">Help</a> / ${escape(topic.group)}</p>
<article>
<h1>${escape(topic.title)}</h1>
${staticTopicHtml(topic.html, imageSize).trim()}
</article>
${pager}`,
  })
}

export function helpFiles(topics: HelpTopic[], imageSize?: ImageSize): Record<string, string> {
  const files: Record<string, string> = { 'help/index.html': helpIndexPage(topics) }
  for (const topic of topics) files[`help/${topic.id}/index.html`] = helpTopicPage(topics, topic, imageSize)
  return files
}

type HtmlNode = string | { tag: string; attrs: string; children: HtmlNode[] }

const VOID_TAGS = new Set(['br'])
const ENTITIES: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', times: '\u00d7', nbsp: ' ' }

function decode(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === '#') return String.fromCodePoint(name[1] === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)))
    return ENTITIES[name] ?? whole
  })
}

function parseHtml(source: string): HtmlNode[] {
  const root: HtmlNode[] = []
  const stack: { tag: string; children: HtmlNode[] }[] = [{ tag: '', children: root }]
  for (const [token, closing, tag, attrs] of source.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|[^<]+/gi)) {
    const open = stack[stack.length - 1]
    if (!tag) open.children.push(decode(token))
    else if (closing) {
      const at = stack.map((n) => n.tag).lastIndexOf(tag.toLowerCase())
      if (at > 0) stack.length = at
    } else {
      const node = { tag: tag.toLowerCase(), attrs, children: [] as HtmlNode[] }
      open.children.push(node)
      if (!VOID_TAGS.has(node.tag) && !attrs.trim().endsWith('/')) stack.push(node)
    }
  }
  return root
}

function attr(node: { attrs: string }, name: string): string | undefined {
  const found = node.attrs.match(new RegExp(`(?:^|\\s)${name}(?:="([^"]*)")?(?=\\s|/|$)`))
  return found ? (found[1] ?? '') : undefined
}

function textOf(nodes: HtmlNode[]): string {
  return nodes.map((n) => (typeof n === 'string' ? n : textOf(n.children))).join('')
}

function codeSpan(text: string): string {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length))
  const fence = '`'.repeat(longest + 1)
  return longest ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`
}

function inlineMarkdown(nodes: HtmlNode[], inCell = false): string {
  return nodes
    .map((n) => {
      if (typeof n === 'string') return n.replace(/\s+/g, ' ')
      const inner = () => inlineMarkdown(n.children, inCell)
      if (n.tag === 'br') return inCell ? '<br>' : '\n'
      if (n.tag === 'strong' || n.tag === 'b') return `**${inner().trim()}**`
      if (n.tag === 'em' || n.tag === 'i') return `*${inner().trim()}*`
      if (n.tag === 'code') return codeSpan(textOf(n.children))
      if (n.tag === 'button') return ''
      if (n.tag === 'a') {
        const topic = attr(n, 'data-topic')
        const href = topic ? `${SITE}${topicPath(topic)}` : attr(n, 'href')
        return href ? `[${inner().trim()}](${href})` : inner()
      }
      return inner()
    })
    .join('')
}

function cellMarkdown(cell: { children: HtmlNode[] }): string {
  return inlineMarkdown(cell.children, true).trim().replace(/\|/g, '\\|')
}

function tableMarkdown(table: { children: HtmlNode[] }): string {
  const rows = elements(table.children).flatMap((n) => (n.tag === 'tr' ? [n] : elements(n.children).filter((r) => r.tag === 'tr')))
  const cells = rows.map((row) => elements(row.children).filter((c) => c.tag === 'td' || c.tag === 'th'))
  const width = Math.max(...cells.map((r) => r.length))
  const line = (row: string[]) => `| ${[...row, ...Array(width - row.length).fill('')].join(' | ')} |`
  const [head, ...body] = cells.map((r) => r.map(cellMarkdown))
  return [line(head), line(Array(width).fill('---')), ...body.map(line)].join('\n')
}

function elements(nodes: HtmlNode[]) {
  return nodes.filter((n): n is Exclude<HtmlNode, string> => typeof n !== 'string')
}

function listMarkdown(list: { tag: string; children: HtmlNode[] }, indent: string): string {
  return elements(list.children)
    .filter((n) => n.tag === 'li')
    .map((li, i) => {
      const marker = list.tag === 'ol' ? `${i + 1}. ` : '- '
      const nested = elements(li.children).filter((n) => n.tag === 'ul' || n.tag === 'ol')
      const text = inlineMarkdown(li.children.filter((n) => typeof n === 'string' || !nested.includes(n))).trim()
      return [`${indent}${marker}${text}`, ...nested.map((n) => listMarkdown(n, indent + ' '.repeat(marker.length)))].join('\n')
    })
    .join('\n')
}

function blocksMarkdown(nodes: HtmlNode[], headingLevel: number): string {
  const blocks: string[] = []
  let inline: HtmlNode[] = []
  const flush = () => {
    const text = inlineMarkdown(inline).trim()
    if (text) blocks.push(text)
    inline = []
  }
  for (const n of nodes) {
    if (typeof n === 'string' || !['p', 'h3', 'h4', 'ul', 'ol', 'pre', 'table', 'figure'].includes(n.tag)) {
      inline.push(n)
      continue
    }
    flush()
    if (attr(n, 'data-app-only') !== undefined) continue
    if (n.tag === 'h3' || n.tag === 'h4') blocks.push(`${'#'.repeat(headingLevel + (n.tag === 'h4' ? 1 : 0))} ${inlineMarkdown(n.children).trim()}`)
    else if (n.tag === 'ul' || n.tag === 'ol') blocks.push(listMarkdown(n, ''))
    else if (n.tag === 'table') blocks.push(tableMarkdown(n))
    else if (n.tag === 'figure') blocks.push(figureMarkdown(n, headingLevel))
    else if (n.tag === 'pre') {
      const code = textOf(n.children).replace(/^\n+|\s+$/g, '')
      const fence = '`'.repeat(Math.max(3, ...(code.match(/`{3,}/g) ?? []).map((run) => run.length + 1)))
      blocks.push(`${fence}\n${code}\n${fence}`)
    } else {
      const text = inlineMarkdown(n.children).trim().replace(/ *\n */g, '\n')
      if (text) blocks.push(attr(n, 'class') === 'tip' ? text.replace(/^/gm, '> ') : text)
    }
  }
  flush()
  return blocks.join('\n\n')
}

function findAll(nodes: HtmlNode[], tag: string): Exclude<HtmlNode, string>[] {
  return elements(nodes).flatMap((n) => (n.tag === tag ? [n] : findAll(n.children, tag)))
}

function figureMarkdown(figure: { children: HtmlNode[] }, headingLevel: number): string {
  const images = findAll(figure.children, 'img').map((img) => `![${attr(img, 'alt') ?? ''}](${SITE}${attr(img, 'src')})`)
  const caption = findAll(figure.children, 'figcaption').map((c) => `*${inlineMarkdown(c.children).trim()}*`)
  const lists = elements(figure.children).filter((n) => n.tag === 'ol' || n.tag === 'ul')
  return [...images, ...caption, ...lists.map((list) => blocksMarkdown([list], headingLevel))].join('\n\n')
}

export function topicMarkdown(topicHtml: string, headingLevel = 4): string {
  return blocksMarkdown(parseHtml(topicHtml), headingLevel)
}

export function llmsFullTxt(topics: HelpTopic[]): string {
  const groups = groupsOf(topics)
    .map((group) => `## ${group}\n\n${topics
      .filter((t) => t.group === group)
      .map((t) => `### ${t.title}\n\nOn the web: ${SITE}${topicPath(t.id)}\n\n${topicMarkdown(t.html)}`)
      .join('\n\n')}`)
    .join('\n\n')
  return `# ${APP_NAME}

> ${DESCRIPTION}

The editor at ${SITE}/ is a single-page app that needs JavaScript. Everything runs in the browser and is saved there; nothing is uploaded. Below is all of its help, the same text as the Help button in the app.

${groups}
`
}

export function llmsTxt(topics: HelpTopic[]): string {
  const groups = groupsOf(topics)
    .map((group) => `## ${group}\n\n${topics
      .filter((t) => t.group === group)
      .map((t) => `- [${t.title}](${SITE}${topicPath(t.id)}): ${topicSummary(t)}`)
      .join('\n')}`)
    .join('\n\n')
  return `# ${APP_NAME}

> ${DESCRIPTION}

The editor at ${SITE}/ is a single-page app that needs JavaScript. All its help is also at ${SITE}${HELP_PATH} as static HTML pages, one per topic below, and as one Markdown file at ${SITE}/llms-full.txt.

${groups}
`
}

export function robotsTxt(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`
}

export function sitemapXml(topics: HelpTopic[]): string {
  const urls = ['/', HELP_PATH, ...topics.map((t) => topicPath(t.id))]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `<url><loc>${SITE}${path}</loc></url>`).join('\n')}
</urlset>
`
}
