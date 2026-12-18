import { CARD_TYPES } from '../cardTypes'
import { CARD_FIELDS, type CardField } from '../io/cardFields'
import { FRAME_WORDS } from '../frameWords'
import { FIRST_EDITION_FRAME_WORDS } from '../firstEditionWords'
import { TEXT_FIELDS } from '../translation'

const html = String.raw

function escape(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function typeLabel(id: string): string {
  return CARD_TYPES.find((t) => t.id === id)?.label ?? id
}

function editionNote(edition: string | undefined): string {
  if (edition === '1e') return 'first'
  if (edition === '2e') return 'second'
  return 'both'
}

function fieldRow(field: CardField): string {
  const key = field.key === field.column ? '' : html`<br><small>JSON: <code>${field.key}</code></small>`
  const usedBy = field.types ? html`<br><small>Used by: ${field.types.map(typeLabel).join(', ')}</small>` : ''
  const json = field.json ? html`<br><small>JSON: <code>${escape(field.json)}</code></small>` : ''
  return html`<tr><td><code>${field.column}</code>${key}</td><td>${field.what}${usedBy}</td><td><code>${escape(field.example)}</code>${json}</td></tr>`
}

function typeRow(type: (typeof CARD_TYPES)[number]): string {
  return html`<tr><td><code>${type.id}</code></td><td>${type.label}</td><td>${editionNote(type.edition)}</td></tr>`
}

const sample = {
  cards: [
    { name: 'Longsword', type: 'weapon', level: '1', traits: ['Sword', 'Melee', 'Slashing'], check: 'Strength or Melee 8', powers: 'For your combat check, reveal to use Strength or Melee + 1d8.\n\nRecharge to add 1d4.' },
    { name: 'Goblin Raider', type: 'monster', level: '1', traits: ['Goblin'], check: 'Combat 9', powers: 'If undefeated, discard a random card.', count: 3 },
  ],
}

export const TRANSLATED_LINES = [
  { key: 'list.N', what: 'Line N of <code>list</code>.' },
  { key: 'skills.N', what: 'Line N of <code>skills</code>, skill lines only; attribute lines take their word from <code>words</code>.' },
  { key: 'proficiencies', what: 'All of <code>proficiencies</code>, when it has <code>[ ]</code> boxes. Without them each proficiency is a word in <code>words</code>.' },
  { key: 'wildcard.N.title', what: 'Title of wildcard box N.' },
  { key: 'wildcard.N.text', what: 'Text of wildcard box N.' },
  { key: 'roster.N', what: 'Roster column name N.' },
  { key: 'roster.R.C', what: 'Roster cell in row R, column C.' },
]

const translatedSample = {
  cards: [{ id: 'longsword', name: 'Longsword', type: 'weapon', level: '1', traits: ['Sword', 'Melee'], check: 'Strength or Melee 8', powers: 'Recharge to add 1d4.' }],
  translations: {
    German: {
      cards: { longsword: { name: { text: 'Langschwert', english: 'Longsword' }, powers: { text: 'Lade auf, um 1d4 hinzuzufügen.', english: 'Recharge to add 1d4.' } } },
      words: { sword: 'Schwert', melee: 'Nahkampf', strength: 'Stärke' },
      frame: { weapon: 'Waffe', 'check to acquire': 'Erwerbsprobe', powers: 'Fähigkeiten' },
    },
  },
}

function frameWordList(groups: readonly { group: string; words: readonly string[] }[]): string {
  return groups.map((g) => html`${g.group}: ${g.words.map((w) => html`<code>${escape(w.toLowerCase())}</code>`).join(', ')}`).join('<br>')
}

export const FILE_FORMAT_HTML = html`
<p>The exact format, or schema, of the files <strong>Import</strong> &gt; <strong>Add cards</strong> reads, for writing cards outside the app or with another tool. For the short version, see <a data-topic="card-csv">CSV and spreadsheets</a>.</p>
<h3>CSV</h3>
<ul>
  <li>UTF-8, comma separated, a header row with column names, then one card per row.</li>
  <li>Columns can be in any order and any can be left out. A missing or empty cell gets the default. Column names ignore case. Unknown columns are ignored.</li>
  <li>Text with commas, quotes or line breaks goes in double quotes, with quotes doubled: <code>"Say ""hi"", then go"</code>. A line break can be a real one inside the quotes or <code>\n</code>.</li>
</ul>
<h3>JSON</h3>
<ul>
  <li>An array of cards, or an object with a <code>cards</code> array.</li>
  <li>Each card is an object. Keys are the CSV column names or the JSON names below. Every value can be written the same way as in a CSV cell; some also take the JSON form shown.</li>
  <li>Numbers can be numbers or strings. <code>\n</code> in a JSON string is a line break.</li>
</ul>
<pre>${escape(JSON.stringify(sample, null, 2))}</pre>
<h3>Columns</h3>
<p>Fields without "Used by" are on every type that prints them.</p>
<table>
  <tr><th>Column</th><th>What</th><th>Example</th></tr>
  ${CARD_FIELDS.map(fieldRow).join('\n  ')}
</table>
<p><code>id</code> is added at the end by <strong>Save</strong> &gt; <strong>CSV</strong> when the set has <a data-topic="card-languages">languages</a>. Leave it out for new cards.</p>
<h3>Card types</h3>
<p>The <code>type</code> column takes the id or the name. A set's <a data-topic="card-types">own types</a> go by the name they have in that set. A set takes only the types of its edition; a file with cards of the other edition is refused.</p>
<table>
  <tr><th>Id</th><th>Name</th><th>Edition</th></tr>
  ${CARD_TYPES.map(typeRow).join('\n  ')}
</table>
<h3>Translations</h3>
<p>Optional. Leave this out and the cards come in English only. A CSV can't hold translations; in JSON use the object form with a <code>translations</code> object next to <code>cards</code>, one entry per language, in the format below. See <a data-topic="card-languages">Languages</a> for how they work in the app.</p>
<pre>${escape(JSON.stringify(translatedSample, null, 2))}</pre>
<ul>
  <li>The language name is any text, like <code>German</code>. It shows up in the Language menu.</li>
  <li><code>cards</code> is keyed by the card's <code>id</code>, so cards with translations need one. Any unique text works; the app gives them new ids when it has to and keeps the translations with their cards.</li>
  <li>Each card text is <code>{ "text": ..., "english": ... }</code>. <code>english</code> is the English text it was translated from. When it doesn't match the card, the editor says the English text changed.</li>
  <li><code>words</code> translates traits, special traits, skills in checks, attributes and proficiencies, once for the whole set. Keys are the English words in lowercase.</li>
  <li><code>frame</code> translates the words printed on the frame. Keys are the English words in lowercase; a set's own type names go here too.</li>
  <li>Anything left out prints in English.</li>
</ul>
<p>Translated card texts, by key:</p>
<table>
  <tr><th>Key</th><th>What</th></tr>
  ${TEXT_FIELDS.map((f) => html`<tr><td><code>${f.key}</code></td><td>${f.label}</td></tr>`).join('\n  ')}
  ${TRANSLATED_LINES.map((l) => html`<tr><td><code>${l.key}</code></td><td>${l.what}${l.key.includes('.') ? ' Counted from 0.' : ''}</td></tr>`).join('\n  ')}
</table>
<p>Frame words, second edition:<br>${frameWordList(FRAME_WORDS)}</p>
<p>Frame words, first edition:<br>${frameWordList(FIRST_EDITION_FRAME_WORDS)}</p>
<h3>After import</h3>
<p>After a CSV import the status line counts unknown types and <code>back</code> names with no matching card, and shows the first one. The cards still come in, so you can fix them in the editor.</p>
`
