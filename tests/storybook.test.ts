import { EMBER_CROWN_CARDS } from '../src/demoSet'
import { highlightStorybook } from '../src/storybook/highlight'
import { describe, expect, it } from 'vitest'
import { inline, pageIndexForLine, pageMarkup, parseJournalFull, parseStorybook, parseStorybookFull } from '../src/storybook/markdown'
import { adjustSpacing, appendBackCover, insertAfterCover, placeImage, prependCover } from '../src/storybook/editing'
import { CREDITS_PAGE, HAS_CREDITS } from '../src/storybook/credits'
import type { SpacingKey } from '../src/storybook/spacing'
import { SAMPLE_JOURNAL, SAMPLE_STORYBOOK } from '../src/storybook/sample'
import { entryNames, numberEntries, parseKeywords } from '../src/storybook/journal'

describe('storybook markdown', () => {
  it('splits pages on \\page and carries the header band', () => {
    const pages = parseStorybook('# Adventure 1\n\nText\n\\page\nMore\n\\page\n# Adventure 2\nEnd')
    expect(pages.map((p) => p.header)).toEqual(['Adventure 1', 'Adventure 1', 'Adventure 2'])
    expect(pages.map((p) => p.startLine)).toEqual([0, 4, 6])
    expect(pages[0].html).toBe('<p>Text</p>')
  })

  it('escapes html but keeps <br>', () => {
    expect(inline('<b>x</b> a<br>b')).toBe('&lt;b&gt;x&lt;/b&gt; a<br>b')
  })

  it('glues words with \\ and marks hyphen points with \\-', () => {
    expect(inline('lamp\\ oil some\\-thing')).toBe('lamp&nbsp;oil some&shy;thing')
  })

  it('breaks a line where a paragraph line ends in \\', () => {
    const [page] = parseStorybook('First line\\\nsecond line\nsame line')
    expect(page.html).toBe('<p>First line<br>second line same line</p>')
  })

  it('keeps paragraphs whole in :::columns 2 keep', () => {
    const [page] = parseStorybook(':::columns 2 keep\nA\n:::')
    expect(page.html).toBe('<div class="sb-columns keep" style="column-count:2"><p>A</p></div>')
  })

  it('renders bold, italic and check boxes', () => {
    expect(inline('**Danger** *(page 8)* [ ]N')).toBe('<strong>Danger</strong> <em>(page 8)</em> <span class="box"></span>N')
  })

  it('builds a titled table with extra header columns', () => {
    const [page] = parseStorybook(':::table Scenarios | N | H\n**1A** | Name\n:::')
    expect(page.html).toContain('<th colspan="2">Scenarios</th><th class="extra">N</th><th class="extra">H</th>')
    expect(page.html).toContain('<td class="first"><strong>1A</strong></td><td>Name</td><td class="extra"></td><td class="extra"></td>')
  })

  it('continues a table cell on an indented line', () => {
    const [page] = parseStorybook(':::table Story Banes\nHenchmen | Chemist\n  Bandit\n:::')
    expect(page.html).toContain('<td>Chemist<br>Bandit</td>')
  })

  it('keeps an empty first cell', () => {
    const [page] = parseStorybook(':::table Locations\n| Base\n1 | Boat\n:::')
    expect(page.html).toContain('<tr><td class="first"></td><td>Base</td></tr>')
  })

  it('nests directives inside columns', () => {
    const [page] = parseStorybook(':::columns 2\n:::table Locations\n1 | Boat\n:::\n\\column\n:::box During This Scenario\nRule.\n:::\n:::\nAfter')
    expect(page.html).toMatch(/^<div class="sb-columns" style="column-count:2"><table.*<\/table><div class="sb-column-break"><\/div><div class="sb-box">.*<p>Rule.<\/p><\/div><\/div><\/div><p>After<\/p>$/)
  })

  it('moves heading check boxes to the right', () => {
    const [page] = parseStorybook('#### Adventure 1 [ ]N [ ]H')
    expect(page.html).toBe('<h4><span class="title">Adventure 1</span><span class="marks"><span class="mark"><span class="box"></span>N</span><span class="mark"><span class="box"></span>H</span></span></h4>')
  })

  it('resolves art from the image lookup and flags missing ones', () => {
    const [page] = parseStorybook(':::art shark.jpg 80\n\n:::art nope.jpg', (n) => (n === 'shark.jpg' ? 'data:image/png;base64,AA' : undefined))
    expect(page.html).toContain('<img class="sb-art" src="data:image/png;base64,AA" alt="" style="height:80mm">')
    expect(page.html).toContain('Image not found: nope.jpg')
  })

  it('reads art options in any order and marks wide art', () => {
    const img = () => 'data:image/png;base64,AA'
    const [page] = parseStorybook(':::art 60 wide bridge.jpg', img)
    expect(page.html).toBe('<img class="sb-art wide" src="data:image/png;base64,AA" alt="" style="height:60mm">')
  })

  it('finds the page for a line', () => {
    const pages = parseStorybook('a\n\\page\nb\n\\page\nc')
    expect([0, 1, 2, 3, 4].map((l) => pageIndexForLine(pages, l))).toEqual([0, 0, 1, 1, 2])
  })

  it('renders the sample', () => {
    const pages = parseStorybook(SAMPLE_STORYBOOK)
    expect(pages).toHaveLength(11)
    expect(pages[0].kind).toBe('cover')
    expect(pages[1].html).toContain('<h2>Credits</h2>')
    expect(pages[10].kind).toBe('backcover')
    for (const [, title, page] of SAMPLE_STORYBOOK.matchAll(/\| (.+) \*\(page (\d+)\)\*/g)) expect(pages[Number(page) - 1].html).toContain(title)
    expect(pages.slice(2, 10).map((p) => p.header)).toEqual([
      ...Array(2).fill('Adventure Path: The Ember Crown'),
      ...Array(2).fill('Adventure 1: Ashes on the Road'),
      ...Array(2).fill('Adventure 2: The Ledger War'),
      ...Array(2).fill('Adventure 3: The Cinder Gate'),
    ])
  })

  it('renders the samples without warnings', () => {
    const numbers = numberEntries(entryNames(SAMPLE_JOURNAL), {})
    const keywords = parseKeywords(SAMPLE_JOURNAL)
    expect(parseStorybookFull(SAMPLE_STORYBOOK, () => undefined, new Map(Object.entries(numbers)), keywords).warnings).toEqual([])
    expect(parseJournalFull(SAMPLE_JOURNAL, () => undefined, numbers).warnings).toEqual([])
  })

  it('demo reaches every journal entry and uses every keyword', () => {
    const both = SAMPLE_STORYBOOK + SAMPLE_JOURNAL + JSON.stringify(EMBER_CROWN_CARDS).replace(/\\n/g, '\n')
    const linked = new Set([...both.matchAll(/\[\[([\w-]+)\]\]|->\s*([\w-]+)/g)].map((m) => m[1] ?? m[2]))
    expect(entryNames(SAMPLE_JOURNAL).filter((n) => !linked.has(n))).toEqual([])
    const gained = new Set([...SAMPLE_JOURNAL.matchAll(/^:::gain (.+)$/gm)].map((m) => m[1]))
    const checked = new Set([...both.matchAll(/\{\{(.+?)\}\}/g)].map((m) => m[1]))
    expect(parseKeywords(SAMPLE_JOURNAL).filter((k) => !gained.has(k) || !checked.has(k))).toEqual([])
  })

  it('numbers sections in order and keeps numeric names', () => {
    const md = ':::section b\nB\n:::\n:::section 1\nOne\n:::\n:::section c\nGo to [[b]] or [[1]].\n:::'
    const { sections, pages } = parseStorybookFull(md)
    expect([...sections]).toEqual([['1', 1], ['b', 2], ['c', 3]])
    expect(pages[0].html).toContain('<div class="sb-section" data-section="2"><div class="num">2</div><p>B</p></div>')
    expect(pages[0].html).toContain('Go to <strong class="ref" data-ref="2">2</strong> or <strong class="ref" data-ref="1">1</strong>.')
  })

  it('resolves references across pages', () => {
    const { pages, warnings } = parseStorybookFull('Read [[later]].\n\\page\n:::section later\nHi\n:::')
    expect(pages[0].html).toBe('<p>Read <strong class="ref" data-ref="1">1</strong>.</p>')
    expect(warnings).toEqual([])
  })

  it('warns about missing and duplicate sections', () => {
    const { pages, warnings } = parseStorybookFull(':::section a\n:::\n:::section a\n:::\nGo to [[nope]].')
    expect(warnings).toEqual(['Section "a" is defined twice', 'No section named "nope"'])
    expect(pages[0].html).toContain('<strong class="ref bad">nope?</strong>')
  })

  it('renders choices with the target number', () => {
    const [page] = parseStorybook(':::choices\nOpen the *door* -> door\nJust text\n:::\n:::section door\n:::')
    expect(page.html).toContain('<ul class="sb-choices"><li><span class="text">Open the <em>door</em></span><span class="dots"></span><strong class="ref" data-ref="1">1</strong></li><li><span class="text">Just text</span></li></ul>')
  })

  it('does not read a section id as a check box', () => {
    const [page] = parseStorybook(':::section x\n:::\nGo to [[x]].')
    expect(page.html).toContain('Go to <strong class="ref" data-ref="1">1</strong>.')
  })

  it('marks booklet pages as odd/even, single pages not, and low ink', () => {
    const [page] = parseStorybook('# Head\nText')
    expect(pageMarkup(page, 0, { lowInk: false, layout: 'single' })).toMatch(/^<div class="sb-page single"><div class="sb-head">Head<\/div>/)
    expect(pageMarkup(page, 1, { lowInk: false, layout: 'single' })).toMatch(/^<div class="sb-page single">/)
    expect(pageMarkup(page, 0, { lowInk: false, layout: 'booklet' })).toMatch(/^<div class="sb-page booklet odd">/)
    expect(pageMarkup(page, 1, { lowInk: true, layout: 'booklet' })).toMatch(/^<div class="sb-page booklet even low-ink">/)
    expect(pageMarkup(page, 0, { lowInk: false, layout: 'single', pageSize: 'a5' })).toMatch(/^<div class="sb-page single size-a5">/)
  })

  it('renders a cover page with art, logo, title and subtitle and no bands', () => {
    const img = (n: string) => (n === 'art.jpg' || n === 'logo.png' ? `data:image/png;base64,${n}` : undefined)
    const { pages } = parseStorybookFull(':::cover art.jpg logo=logo.png\n# Storybook: *Ember*\nFor 1-6 characters\n:::\n\\page\n# Band\nText', img)
    expect(pages[0].kind).toBe('cover')
    expect(pages[0].html).toBe(
      '<div class="sb-cover"><img class="sb-cover-art" src="data:image/png;base64,art.jpg" alt=""><img class="sb-cover-logo" src="data:image/png;base64,logo.png" alt=""><div class="sb-cover-title"><div class="title">Storybook: <em>Ember</em></div><div class="subtitle">For 1-6 characters</div></div></div>',
    )
    expect(pageMarkup(pages[0], 0, { lowInk: false, layout: 'booklet' })).toBe(`<div class="sb-page booklet odd cover">${pages[0].html}</div>`)
    expect(pages[1].header).toBe('Band')
  })

  it('moves the back cover to the end and warns about a cover that is not first', () => {
    const { pages, warnings } = parseStorybookFull('Intro\n\\page\n:::backcover\nBlurb\n:::\n\\page\nMore\n\\page\n:::cover\nTitle\n:::')
    expect(pages.map((p) => p.kind)).toEqual(['page', 'page', 'cover', 'backcover'])
    expect(pages[3].html).toContain('<div class="sb-back-text"><p>Blurb</p></div>')
    expect(warnings).toContain('The cover is not the first page')
  })

  it('maps a line inside the moved back cover to its page', () => {
    const { pages } = parseStorybookFull('A\n\\page\n:::backcover\n:::\n\\page\nB')
    expect(pageIndexForLine(pages, 3)).toBe(2)
    expect(pageIndexForLine(pages, 6)).toBe(1)
  })
})

describe('text spacing', () => {
  const html = (text: string) => parseStorybook(text)[0].html

  it('spaces a few words', () => {
    expect(html('The [smell of **oil**]{letters=-2} stays.')).toBe('<p>The <span style="letter-spacing:-0.02em">smell of <strong>oil</strong></span> stays.</p>')
    expect(html('A [done [x] job]{letters=1.5}')).toContain('<span style="letter-spacing:0.015em">done <span class="box">')
    expect(html(':::table T\n[long name]{letters=-1} | b\n:::')).toContain('<span style="letter-spacing:-0.01em">long name</span>')
  })

  it('spaces a paragraph, list item or heading', () => {
    expect(html('One\ntwo. {letters=-2}\n\nThree.')).toBe('<p style="letter-spacing:-0.02em">One two.</p><p>Three.</p>')
    expect(html('- a {letters=1}\n- b')).toBe('<ul><li style="letter-spacing:0.01em">a</li><li>b</li></ul>')
    expect(html('## Title {letters=-1}')).toBe('<h2 style="letter-spacing:-0.01em">Title</h2>')
  })

  it('spaces a section without a wrapper, and the closest value wins', () => {
    expect(html(':::columns 2\n:::spacing letters=-2\nOne.\n\nTwo. {letters=1}\n:::\nThree.\n:::')).toBe(
      '<div class="sb-columns" style="column-count:2"><p style="letter-spacing:-0.02em">One.</p><p style="letter-spacing:0.01em">Two.</p><p>Three.</p></div>',
    )
  })

  it('caps the amount and leaves other braces alone', () => {
    expect(html('One. {letters=-50}')).toContain('letter-spacing:-0.05em')
    expect(html('One {big=2}')).toBe('<p>One {big=2}</p>')
  })

  const press = (text: string, selected: string, ...steps: (number | [SpacingKey, number])[]) => {
    let start = text.indexOf(selected)
    let end = start + selected.length
    for (const step of steps) {
      const [key, by] = typeof step === 'number' ? (['letters', step] as const) : step
      const edit = adjustSpacing(text, start, end, key, by)
      if (!edit) return null
      text = edit.text
      start = edit.anchor ?? edit.caret
      end = edit.caret
    }
    return text
  }

  it('buttons wrap, adjust and unwrap selected words', () => {
    expect(press('The lamp oil here', 'lamp oil', -1, -1)).toBe('The [lamp oil]{letters=-2} here')
    expect(press('The lamp oil here', 'lamp oil ', -1, 1)).toBe('The lamp oil here')
    expect(press('The lamp oil here', 'lamp oil', -1, 1, 1)).toBe('The [lamp oil]{letters=1} here')
    expect(press(':::table T\nlong name | b\n:::', 'long name', -1)).toBe(':::table T\n[long name]{letters=-1} | b\n:::')
  })

  it('buttons space the paragraph at the cursor', () => {
    const at = (text: string, caret: number, step: number) => adjustSpacing(text, caret, caret, 'letters', step)?.text
    expect(at('One\ntwo.\n\nThree.', 1, -1)).toBe('One\ntwo. {letters=-1}\n\nThree.')
    expect(at('One. {letters=-1}', 17, -1)).toBe('One. {letters=-2}')
    expect(at('One. {letters=-1}', 1, 1)).toBe('One.')
    expect(at('- item', 3, 1)).toBe('- item {letters=1}')
    expect(press('All of it.', 'All of it.', -1, -1)).toBe('All of it. {letters=-2}')
  })

  it('buttons wrap several paragraphs in a block', () => {
    const text = 'One.\n\nTwo.\n\nThree.'
    expect(press(text, 'ne.\n\nTw', -1, -1)).toBe(':::spacing letters=-2\nOne.\n\nTwo.\n:::\n\nThree.')
    expect(press(text, 'ne.\n\nTw', -1, 1)).toBe(text)
  })

  it('buttons do nothing where spacing would break the page', () => {
    expect(press('One.\n\n\\page\n\nTwo.', 'One.\n\n\\page\n\nTwo.', -1)).toBeNull()
    expect(press(':::box T\nOne.\n:::', ':::box T\nOne.', -1)).toBeNull()
    expect(press(':::entry a\nOne.\n:::', ':::entry a\nOne.\n:::', -1)).toBeNull()
    expect(adjustSpacing(':::table T\na | b\n:::', 12, 12, 'words', -2)).toBeNull()
    expect(adjustSpacing('\\page', 2, 2, 'letters', -1)).toBeNull()
  })

  it('sets letters and words apart or together', () => {
    expect(html('[a b]{letters=-2 words=-4} c')).toContain('<span style="letter-spacing:-0.02em;word-spacing:-0.04em">a b</span>')
    expect(html('One. {words=+3}')).toBe('<p style="word-spacing:0.03em">One.</p>')
    expect(html('One. {words=-99}')).toContain('word-spacing:-0.1em')
    expect(html(':::spacing letters=-2 words=-4\nOne. {words=2}\n:::')).toBe('<p style="letter-spacing:-0.02em;word-spacing:0.02em">One.</p>')
    expect(html(':::spacing letters=-2\n:::spacing words=-4\nOne.\n:::\n:::')).toBe('<p style="letter-spacing:-0.02em;word-spacing:-0.04em">One.</p>')
  })

  it('buttons keep the other setting', () => {
    expect(press('The lamp oil here', 'lamp oil', -1, ['words', -2])).toBe('The [lamp oil]{letters=-1 words=-2} here')
    expect(press('The lamp oil here', 'lamp oil', -1, ['words', -2], 1)).toBe('The [lamp oil]{words=-2} here')
    expect(press('One two.', 'One two.', ['words', -2], -1)).toBe('One two. {letters=-1 words=-2}')
    expect(press('One.\n\nTwo.', 'One.\n\nTwo.', -1, ['words', 2])).toBe(':::spacing letters=-1 words=2\nOne.\n\nTwo.\n:::')
  })
})

describe('storybook editing', () => {
  it('puts an image on an art or cover line, replacing the placeholder', () => {
    const text = 'Intro\n:::art image-name.jpg 85\nMore'
    expect(placeImage(text, 10, 'ship.jpg')).toEqual({ text: 'Intro\n:::art ship.jpg 85\nMore', caret: 24 })
    expect(placeImage(':::cover logo=l.png', 3, 'a.jpg').text).toBe(':::cover a.jpg logo=l.png')
    expect(placeImage(':::backcover', 12, 'b.jpg').text).toBe(':::backcover b.jpg')
    expect(placeImage(':::art 60 wide', 3, 'c.jpg').text).toBe(':::art c.jpg 60 wide')
  })

  it('adds an art block after the current line elsewhere', () => {
    expect(placeImage('Some text\nNext', 4, 'a.jpg')).toEqual({ text: 'Some text\n\n:::art a.jpg 70\n\nNext', caret: 27 })
  })

  it('prepends a cover page and appends a back cover page', () => {
    expect(prependCover('\n\n# Hi', ':::cover\nT\n:::\n').text).toBe(':::cover\nT\n:::\n\n\\page\n\n# Hi')
    expect(appendBackCover('# Hi\n\n', ':::backcover\n:::\n').text).toBe('# Hi\n\n\\page\n\n:::backcover\n:::\n')
  })
})

describe('credits page', () => {
  const block = '## Credits\n'
  const cover = ':::cover\nT\n:::'

  it('goes right after the cover', () => {
    const edit = insertAfterCover(`${cover}\n\n\\page\n\n# Hi`, block)
    expect(edit.text).toBe(`${cover}\n\n\\page\n\n## Credits\n\n\\page\n\n# Hi`)
    expect(edit.text.slice(edit.caret).startsWith(block)).toBe(true)
    expect(insertAfterCover(cover, block).text).toBe(`${cover}\n\n\\page\n\n## Credits\n`)
    expect(insertAfterCover(`${cover}\n:::entry a\nText\n:::`, block).text).toBe(`${cover}\n\n\\page\n\n## Credits\n\n\\page\n\n:::entry a\nText\n:::`)
  })

  it('is the first page without a cover', () => {
    expect(insertAfterCover('# Hi', block).text).toBe('## Credits\n\n\\page\n\n# Hi')
    expect(insertAfterCover('', block).text).toBe(block)
  })

  it('leaves the header of the next pages alone', () => {
    const { pages, warnings } = parseStorybookFull(insertAfterCover(`${cover}\n\\page\nText`, CREDITS_PAGE).text)
    expect(pages.map((p) => p.header)).toEqual(['', '', ''])
    expect(warnings).toEqual([])
    expect(HAS_CREDITS.test(CREDITS_PAGE)).toBe(true)
  })
})

describe('editor highlighting', () => {
  const plain = (html: string) => html.replace(/<span [^>]*>/g, '').replace(/<\/span>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')

  it('keeps the text exactly, with a trailing newline', () => {
    const md = '# Title\n:::art a.jpg 60 wide\n**Danger** | x<br>y\nGo to [[s1]] -> s2 *(page 2)*\n\\page\n:::\n<b>&'
    expect(plain(highlightStorybook(md))).toBe(md + '\n')
  })

  it('marks directives, breaks, headings and inline parts', () => {
    expect(highlightStorybook(':::art a.jpg 60')).toBe('<span class="hl-dir">:::art</span><span class="hl-arg"> a.jpg 60</span>\n')
    expect(highlightStorybook('\\page')).toBe('<span class="hl-break">\\page</span>\n')
    expect(highlightStorybook('## A [[x]]')).toBe('<span class="hl-h hl-h2">##</span> A <span class="hl-ref">[[x]]</span>\n')
  })

  const marks = (md: string) =>
    [...highlightStorybook(md).matchAll(/<span class="hl-dir ?([^"]*)"(?: data-label="([^"]*)")?>/g)].map((m) => (m[2] ? `${m[1]} ${m[2]}` : m[1]))

  it('colors a block and its close by depth and labels the close', () => {
    expect(marks(':::columns 2\n:::table Locations | N\n:::\n\\column\n:::box Rules\n:::art a.jpg\n:::\n:::')).toEqual([
      'hl-d0', 'hl-d1', 'hl-d1 end of table: Locations', 'hl-d1', '', 'hl-d1 end of box: Rules', 'hl-d0 end of columns',
    ])
    expect(marks(':::box\n:::box\n:::box\n:::box\n:::\n:::\n:::\n:::').slice(0, 4)).toEqual(['hl-d0', 'hl-d1', 'hl-d2', 'hl-d0'])
  })

  it('marks unclosed, unmatched and unknown directives', () => {
    expect(marks(':::columns 2\n:::box\n:::')).toEqual(['hl-bad', 'hl-d1', 'hl-d1 end of box'])
    expect(marks(':::')).toEqual(['hl-bad closes nothing'])
    expect(marks(':::tabel X\n:::')).toEqual(['hl-bad', 'hl-bad closes nothing'])
    expect(marks(':::box\n\\page\n:::')).toEqual(['hl-bad', 'hl-bad closes nothing'])
  })

  it('finds no broken pairs in the samples', () => {
    expect(highlightStorybook(SAMPLE_STORYBOOK)).not.toContain('hl-bad')
    expect(highlightStorybook(SAMPLE_JOURNAL)).not.toContain('hl-bad')
  })

  it('escapes block titles in labels', () => {
    expect(highlightStorybook(':::box "A" <b>\n:::')).toContain('data-label="end of box: &quot;A&quot; &lt;b&gt;"')
  })
})
