export interface HelpTopic {
  id: string
  group: string
  title: string
  summary?: string
  html: string
}

import { FILE_FORMAT_HTML } from './fileFormat'
import { cardAnatomy, shot } from './figures'

const html = String.raw

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'overview',
    group: 'Getting started',
    title: 'Overview',
    summary: 'The three tabs (Cards, Storybook, Journal), how they link, and where your work is saved.',
    html: html`
<p>The app has three tabs:</p>
<ul>
  <li><strong>Cards</strong>: card sets. Each card is edited on the left and previewed on the right.</li>
  <li><strong>Storybook</strong>: the adventure book with the Adventure Path, adventures and scenarios.</li>
  <li><strong>Journal</strong>: numbered entries that the storybook, other entries and cards send you to.</li>
</ul>
${shot('cards-tab', 'The Cards tab with the card list, the card editor and the card preview', 'The Cards tab: pick a card on the left, edit it in the middle, see it on the right.')}
<p>Storybooks and journals are written as plain text on the left, with a few tags for PACG parts (boxes, tables, covers, entries). The pages on the right update as you type. Click in the text and the preview jumps to that page.</p>
<h3>How the pieces link</h3>
<ul>
  <li>A storybook links to one journal (<strong>Journal</strong> above the preview). Then <code>[[entry-name]]</code> in the storybook prints that entry's number.</li>
  <li>A card set links to a journal too (Cards tab, export panel). Then <code>[[entry-name]]</code> in card text prints the number.</li>
  <li>Storybooks and journals pick a card set under <strong>Cards</strong> above the preview. Then <code>&lt;&lt;Card name&gt;&gt;</code> points at a real card.</li>
</ul>
<p>New to cards? Start with <a data-topic="card-basics">Card fields</a>.</p>
<p>The Ember Crown demo has all three linked. It's the fastest way to see how things fit: open it, click around, change things.</p>
<p><strong>Theme</strong> in the toolbar sets the colors of the app: Auto follows your system, Light and Dark stay as picked. Cards, pages and PDFs look the same in all of them.</p>
<p class="tip">Everything is saved in your browser as you type. Nothing is uploaded. Use <strong>Save</strong> in the toolbar to keep a copy or move it to another computer. See <a data-topic="manage">Managing storybooks and journals</a>.</p>
`,
  },
  {
    id: 'manage',
    group: 'Getting started',
    title: 'Managing storybooks and journals',
    html: html`
<p>The second bar of the toolbar works the same way on the Storybook and Journal tabs.</p>
<table>
  <tr><th>Where</th><th>What's in it</th></tr>
  <tr><td>Name of the open one</td><td>Switch between your storybooks (or journals), start a <strong>new</strong> one, <strong>open a file</strong> (a saved <code>.zip</code> or a plain <code>.md</code> text file) as a new one, or <strong>add the sample</strong>.</td></tr>
  <tr><td>Save</td><td><strong>Storybook file</strong> or <strong>Journal file</strong> is a <code>.zip</code> with text, settings and images. A storybook's zip also carries its linked journal. <strong>Markdown</strong> is the text only.</td></tr>
  <tr><td>...</td><td><strong>Rename</strong> (links from other books keep working), <strong>Duplicate</strong> with text, settings and images, and <strong>Delete</strong>, which can't be undone.</td></tr>
</table>
<p>Your work lives in the browser's storage. Clearing site data deletes it, so save a file now and then. <strong>About</strong> (click the version at the top) shows how much space it takes up and if the browser may delete it when your disk gets full. To start over with the demo content, see <a data-topic="reset">Resetting the app</a>.</p>
`,
  },
  {
    id: 'editor',
    group: 'Getting started',
    title: 'The editor',
    summary: 'Writing storybooks and journals: snippet buttons, lists for journal refs, keywords and cards, and images.',
    html: html`
${shot('storybook-tab', 'The Storybook tab with the text on the left and its pages on the right', 'The Storybook tab: the text on the left, the pages on the right. Click in the text and the pages follow.')}
<p>Above the text area:</p>
<ul>
  <li><strong>Snippet buttons</strong> (Scenario, Story banes, Locations, Reward, Entry...) insert a ready block at the cursor. Edit the placeholder text after.</li>
  <li><strong>Journal ref</strong>, <strong>Use keyword</strong> and <strong>Card</strong> put the brackets at the cursor and open a list to pick from. See below.</li>
  <li><strong>Cover</strong> and <strong>Back cover</strong> add a cover page, <strong>Credits</strong> adds a <a data-topic="credits">credits page</a>. They grey out once the book has one.</li>
  <li><strong>Images</strong>: the strip of thumbnails. See <a data-topic="images">Adding images</a>.</li>
</ul>
<p>Type <code>[[</code>, <code>{{</code> or <code>&lt;&lt;</code> and a list of journal entries, keywords or cards opens. Keep typing to filter it, move with the arrow keys, pick with Enter, Tab or a click. Esc closes it and Ctrl+Space opens it again, also inside a finished reference. Card text has the same lists for entries and keywords.</p>
<p>Tags are colored as you type. A block and the <code>:::</code> that closes it share a color, and blocks inside it get another one. The small gray text after a closing <code>:::</code> says which block it ends; it is only shown in the editor. Red means a block that is never closed, a <code>:::</code> that closes nothing, or a tag with a typo.</p>
<p>Problems show as notes above the pages: a reference to an entry that doesn't exist, text running past the bottom of a page, a card name that matches two cards. Fix them until the notes are gone.</p>
<p>The <strong>Syntax</strong> list under the text area is a short reminder of every tag. This help explains them in full.</p>
`,
  },
  {
    id: 'backup',
    group: 'Getting started',
    title: 'Backup and moving to another computer',
    html: html`
<p><strong>Backup</strong> in the toolbar &gt; <strong>Back up everything</strong> saves every card set, storybook, journal and image in one <code>.zip</code>, with your color presets and the keywords ticked in the reader.</p>
<p>To move to another computer or browser, open the app there and pick <strong>Backup</strong> &gt; <strong>Restore a backup</strong>.</p>
<p>Restoring <strong>replaces everything</strong> in that browser, and it can't be undone. The app shows what's in the backup and asks first. Close the app in other tabs, or they may save their old content back.</p>
<p>To share or move just one set, storybook or journal, use <strong>Save</strong> instead. Opening that file adds it next to what you already have.</p>
`,
  },
  {
    id: 'reset',
    group: 'Getting started',
    title: 'Resetting the app',
    html: html`
<p>The app changes often, and work saved by an older version can sometimes act up in a newer one. If something looks broken and reloading the page doesn't help, you can reset the app and start from scratch.</p>
<p>A reset deletes every card set, storybook, journal, image and setting in this browser, then brings back the demo content, like on your first visit. It can't be undone.</p>
<p>If only one set, storybook or journal won't open, you don't need a reset. Pick it in the menu with the name: the app offers to <strong>download</strong> it or <strong>delete</strong> just that one.</p>
<h3>Back up first</h3>
<p><strong>Backup</strong> &gt; <strong>Back up everything</strong> saves it all in one file. See <a data-topic="backup">Backup and moving to another computer</a>.</p>
<p>Close the app in other tabs too, or they may save their old content back.</p>
<p>Then click the red <strong>Reset</strong> button next to Help.</p>
<p data-app-only>Or this one: <button class="destructive" data-action="reset">Reset the app...</button></p>
`,
  },
  {
    id: 'card-sets',
    group: 'Cards',
    title: 'Sets and the card list',
    html: html`
<p>Cards live in sets. The second bar of the toolbar is for the open set, and starts with its name.</p>
${shot('set-bar', 'The set bar: set name, Language, Overview, Traits, Import, Save and more set actions', 'The set bar with a second edition set open.')}
<table>
  <tr><th>Where</th><th>What's in it</th></tr>
  <tr><td>Name of the set</td><td>Switch to another set or make a <strong>new</strong> one. <strong>New set...</strong> asks for the edition and the card template. The <strong>demos</strong> are added as new sets too, to look at or start from.</td></tr>
  <tr><td>Language</td><td>Translate the set's cards. See <a data-topic="card-languages">Languages</a>.</td></tr>
  <tr><td>Overview</td><td>What's in the set, in numbers. See <a data-topic="card-overview">Overview of a set</a>.</td></tr>
  <tr><td>Traits</td><td>The set's traits with your notes. See <a data-topic="card-traits">Traits</a>.</td></tr>
  <tr><td>Types</td><td>The set's own card types, in Open 2e and Open 1e sets. See <a data-topic="card-types">Card types</a>.</td></tr>
  <tr><td>Import</td><td><strong>Add cards</strong> from a CSV or JSON file to the set, or <strong>Replace all cards</strong> with the ones in the file. See <a data-topic="card-csv">CSV</a>. <strong>Add images</strong> adds art to the set's image library without placing it. <strong>Set file</strong> opens a saved <code>.zip</code> (or an older <code>.json</code>) as a new set.</td></tr>
  <tr><td>Save</td><td><strong>Set file</strong> is a <code>.zip</code> with every card, image and setting, plus the linked journal. The safe way to back up or share a set. <strong>CSV</strong> is the cards only.</td></tr>
  <tr><td>...</td><td><strong>Rename</strong> the set. <strong>Shrink images</strong> scales down and recompresses its images to the max art size. <strong>Clear</strong> empties the set, <strong>Delete</strong> removes it.</td></tr>
</table>
<h3>The card list</h3>
<ul>
  <li><strong>+ New</strong> adds a card, <strong>Duplicate</strong> copies the selected one, <strong>Delete</strong> deletes it.</li>
  <li><strong>Copy from another set...</strong> copies cards into this set from another one of the same edition.</li>
  <li>The arrows and the <strong>#</strong> box move the selected card. Order is the print order and the card number.</li>
  <li><strong>Sort set...</strong> reorders all cards: by type, by type then level then name, by name, or reversed.</li>
  <li>The filter box matches name, type and traits.</li>
  <li>Right-click a card for Duplicate, the moves and Delete; on a linked character's card also Duplicate character and Delete character.</li>
  <li>A linked character's cards that sit together show as a tree under its first card.</li>
</ul>
`,
  },
  {
    id: 'card-overview',
    group: 'Cards',
    title: 'Overview of a set',
    html: html`
<p><strong>Overview</strong> in the toolbar counts what's in the open set. Click any number to see its cards in the card list; <strong>Show all</strong> brings the rest back.</p>
<ul>
  <li><strong>Cards</strong>: how many of each type there are per level. A dash means none. Letter levels like B come first. Anything else, like a proxy's A1, is under Other.</li>
  <li><strong>Checks</strong>: how many cards ask for each skill, to defeat and to acquire. Below it are common skills, and skills of the set's characters, that no check asks for.</li>
  <li><strong>Difficulty</strong>: the lowest and highest difficulty per type and level, with the average. Combat checks are apart from the rest. <code>#</code> uses the adventure number you type there.</li>
  <li><strong>Traits</strong>: the most used ones first. To rename them or add notes, see <a data-topic="card-traits">Traits</a>.</li>
</ul>
<p>Only the Check field is counted, not checks written in powers or on locations. Copies aren't counted.</p>
`,
  },
  {
    id: 'card-traits',
    group: 'Cards',
    title: 'Traits',
    html: html`
<p><strong>Traits</strong> in the toolbar, next to the set's name, lists every trait in the open set, with how many cards use it. Traits from your cards show up by themselves.</p>
<ul>
  <li><strong>Find or add</strong>: type to filter the list. If the trait isn't there, Add creates it, so you can plan traits before any card has them.</li>
  <li><strong>Note</strong>: when to use the trait and what it means in your set. It shows next to the trait when you add it to a card. Notes are only for you and never print.</li>
  <li><strong>Rename</strong>: change the name and every card with the trait follows. Use the name of another trait to merge the two. Text like "add the Fire trait" in powers doesn't change.</li>
  <li><strong>Delete</strong>: the x removes the trait from the list and from its cards.</li>
</ul>
<p>Each set has its own list. Notes are saved in the set file and come along when you copy cards from another set, but a CSV doesn't hold them. Special traits like Loot and Trigger aren't part of the list.</p>
`,
  },
  {
    id: 'card-basics',
    group: 'Cards',
    title: 'Card fields',
    html: html`
<p>Pick a card in the list and edit it in the middle. The preview on the right updates as you type. The fields shown depend on the type.</p>
${cardAnatomy()}
<table>
  <tr><td>Name, Level</td><td>Top bar of the card. Level can be any text.</td></tr>
  <tr><td>Type</td><td>Picks the frame and color. See <a data-topic="card-types">Card types</a>.</td></tr>
  <tr><td>Copies</td><td>How many of this card the deck has. PDFs print that many when <strong>repeat by copies</strong> is on.</td></tr>
  <tr><td>Back of this card</td><td>Another card from the set to print on this one's back, like a bane roster behind a wildcard, or a location that flips into another one when it closes (the Watchtower in the Ember Crown demo). Cards that get shuffled into decks are better off with the normal back, since a different one gives them away. Type to search by name, type or trait. Both PDFs print the two as one double-sided card, and the back no longer gets a spot of its own. Several cards can share a back. Character cards pair up by themselves, see <strong>double-sided characters</strong> in <a data-topic="card-set-settings">Set settings</a>.</td></tr>
  <tr><td>Traits</td><td>Type to search the set's traits and press Enter to add one; if it doesn't exist yet, it's created. A comma adds exactly what you typed, and you can paste a whole list. Drag the traits to reorder them; Backspace removes the last one. Notes and renaming: the <strong>Traits</strong> button, see <a data-topic="card-traits">Traits</a>.</td></tr>
  <tr><td>Special traits</td><td>Colored bars above the traits: Loot, Trigger, Story, or your own name and color.</td></tr>
  <tr><td>Check label, Check</td><td>The check box on boons and banes. See <a data-topic="card-checks">Checks</a>.</td></tr>
  <tr><td>Powers</td><td>The main text. See <a data-topic="card-text">Formatting card text</a>.</td></tr>
  <tr><td>When this is the hour</td><td>Blessings only: the hour power.</td></tr>
  <tr><td>Flavor text</td><td>Italic text after the powers.</td></tr>
  <tr><td>Set, Set icon, Line at the bottom</td><td>Leave empty to use the set's. Fill in to override for this card only.</td></tr>
</table>
<p>Art has its own topic: <a data-topic="card-art">Card art</a>.</p>
`,
  },
  {
    id: 'card-types',
    group: 'Cards',
    title: 'Card types',
    html: html`
<table>
  <tr><th>Type</th><th>Notes</th></tr>
  <tr><td>Weapon, Spell, Armor, Item, Ally, Blessing</td><td>Boons. Check to acquire, powers, flavor. Blessings also get the hour field.</td></tr>
  <tr><td>Monster, Barrier</td><td>Banes. Check to defeat (or your own label).</td></tr>
  <tr><td>Story Bane</td><td>Henchmen and villains. Pick whether it's a Monster or Barrier story bane.</td></tr>
  <tr><td>Henchman Proxy, Villain Proxy</td><td>Proxy cards: no check, powers or flavor. How many to make: <a data-topic="card-proxies">Proxies</a>.</td></tr>
  <tr><td>Cohort</td><td>A support card, neither boon nor bane. Traits, powers, flavor.</td></tr>
  <tr><td>Scourge, Supporter</td><td>Their own frames. Check, powers and flavor like other cards.</td></tr>
  <tr><td>Location</td><td>At this location / To close / When closed sections and a deck list table by location size. A medium location typically has 9 cards, a small one 3 fewer, a large one 3 more, not counting story banes.</td></tr>
  <tr><td>Character Front</td><td>Description, favored card, deck list with feat counts, cohort.</td></tr>
  <tr><td>Character Skills</td><td>Hand size, proficiencies, skills, powers.</td></tr>
  <tr><td>Character Role, Character Role Alt</td><td>Role name, role text, hand size, proficiencies, powers.</td></tr>
  <tr><td>Character Role Alt Front</td><td>Powers only.</td></tr>
  <tr><td>Wildcard</td><td>Six boxes, each with a title and text. Empty ones print as empty boxes.</td></tr>
  <tr><td>Bane Roster</td><td>A grid of story banes with levels, e.g. <code>Thug (0)</code>, and text below. <code>#</code> prints the adventure level symbol.</td></tr>
</table>
<h3>Your own types</h3>
<p>Sets with the Open 2e or Open 1e template can have their own card types, like the traders, ships and mythic paths of the first edition expansions. <strong>Types</strong> in the set bar adds them: a name, a color and a layout. They show up under <strong>Your types</strong> in the type list. <strong>Copy types from another set</strong> in the same dialog reuses types you made before.</p>
<ol>
  <li>Make a set with <strong>New set...</strong> and pick Open 2e or Open 1e, or switch the template of a set you have in <strong>Set settings</strong>.</li>
  <li>Click <strong>Types</strong> in the set bar. Type a name, pick a color and a layout, then <strong>Add</strong>.</li>
  <li>Add a card and pick the type under <strong>Your types</strong>. Fill it in like any other card.</li>
</ol>
<table>
  <tr><th>Layout</th><th>Looks like</th></tr>
  <tr><td>boon</td><td>An item: check to acquire, powers, traits.</td></tr>
  <tr><td>bane</td><td>A monster: check to defeat, powers, traits.</td></tr>
  <tr><td>support</td><td>Art and powers, like a cohort or a 1e trader.</td></tr>
  <tr><td>tracker</td><td>A sideways card with art, a line of text and a two-column list to check off, like the Mummy's Mask bazaar. One entry per line; <code>[x]</code> prints a ticked box.</td></tr>
</table>
<p>The types belong to the set. Copying a card to another set brings its type along. Older versions of the app can't open a set that has its own types. The PACG 2e frames can't draw them; those cards show a gray placeholder.</p>
`,
  },
  {
    id: 'card-proxies',
    group: 'Cards',
    title: 'Proxies',
    html: html`
<p>Proxies stand in for a story bane when a scenario needs several copies of it. The story bane stays faceup next to the scenario, the proxies get shuffled into the locations.</p>
<p>They go by letter and number: A1, A2, A3 are all Proxy A. Put that in the card's <strong>Level</strong> field and it prints as PROXY A1. In the storybook, write the letter after the story bane:</p>
<pre><code>**Henchmen (Closing)** | &lt;&lt;Ash Cultist&gt;&gt;–Proxy A</code></pre>
<h3>How many to make</h3>
<p>Enough for your scenario with the most players. Scenarios usually have 1 or 2 more locations than characters, not counting the Base, and each location gets one story bane. With 2 more:</p>
<table>
  <tr><th>Characters</th><th>Locations</th><th>Most Proxy A cards</th></tr>
  <tr><td>1</td><td>3</td><td>A1 to A3</td></tr>
  <tr><td>4</td><td>6</td><td>A1 to A6</td></tr>
  <tr><td>6</td><td>8</td><td>A1 to A8</td></tr>
</table>
<ul>
  <li>A1 to A8 covers the full 1 to 6 characters the game supports.</li>
  <li>Plenty of scenarios have no villain, only henchmen. If the only henchman is a Proxy A, every location gets one, so you need the full number.</li>
  <li>There can be several closing henchmen. List the proxied one last: the villain and the other henchmen go in first, and Proxy A fills the locations that are left. Each of them means one less proxy.</li>
  <li>Proxy A is the one you need most. Proxy B is for a second story bane with copies, and Proxy C is rare.</li>
  <li>If a scenario shuffles a Proxy B into each location, you need as many of those as locations too.</li>
</ul>
<p>The Ember Crown demo is for 1 to 4 characters, and A1 to A4 is enough. Its scenario 2B has no villain: with 4 characters there are 6 locations, 2 go to Corvin Ashe and the Masked Arsonist, and 4 to Proxy A.</p>
<h3>Your own proxies</h3>
<p>The proxies from the Core Set work with any adventure. If you make your own, say in the storybook which letter they replace and any rule they add, like the demo does in its During This Adventure Path box.</p>
`,
  },
  {
    id: 'card-first-edition',
    group: 'Cards',
    title: 'First edition sets',
    html: html`
<p>Pick <strong>New set...</strong> in the set menu, then <strong>First edition</strong>, to make cards for the first edition of the game. The edition is set when you make the set and can't be changed later, since the two editions have different card types and rules wording.</p>
<p><strong>Add first edition demo</strong> in the same menu adds a set with an example of every type.</p>
<ul>
  <li><strong>Types</strong>: weapon, spell, armor, item, ally, blessing, loot, monster, barrier, henchman, villain, location, scenario, adventure, Adventure Path, character, role and token.</li>
  <li><strong>Sections</strong>: Powers gets its black bar by itself. A line like <code># Recharge</code> in Powers starts another bar, with the text under it.</li>
  <li><strong>Type box</strong>: for henchmen, villains and loot, the small box that says what they count as.</li>
  <li><strong>Level</strong>: B for the base set, C for the character add-on deck, or the adventure deck number.</li>
  <li><strong>Set name</strong>: printed at the top, next to the set icon. <strong>Set logo</strong> in Set settings puts a wide image there instead.</li>
  <li><strong>Art</strong>: on boons and banes it fills the window from the top of the card, behind the set name bar. Move it down to keep the bar clear.</li>
  <li><strong>Locations</strong>: <strong>+ Closed side</strong> makes the back, with the name and art copied from the front. The art turns sepia by itself. Add a description, and fill in only the sections that still apply after closing. PDFs print both sides as one card.</li>
  <li><strong>Story cards</strong>: scenarios, adventures and Adventure Paths. <strong>+ Back side</strong> makes the back. Lists have one entry per line. Locations on a scenario's back get their player counts by themselves (1, 1, 1, 2, 3, 4, 5, 6); start a line with a number to set your own, like <code>1-6 Death Zone</code>.</li>
  <li><strong>Characters</strong>: Character Skills is the side with skills and powers, Character Front the side with the cards list. Link them, then add roles and a token from there. Each power gets its own row. In <strong>Proficient with</strong>, a plain name prints checked and <code>[ ]</code> prints an empty box. Art with a transparent background stands over the name band, like on the real cards.</li>
</ul>
<p>First edition sets can have <a data-topic="card-types">your own types</a> too, like traders or ships.</p>
<p>Cards from a second edition set can be imported if first edition has their type. Their text isn't converted. Locations keep the deck counts of their medium size.</p>
`,
  },
  {
    id: 'card-checks',
    group: 'Cards',
    title: 'Checks',
    html: html`
<p>One check per line: skills, then the difficulty.</p>
<pre><code>Strength or Melee 8</code></pre>
<ul>
  <li>Skills split by <code>or</code>, commas or <code>/</code> stack in the check box.</li>
  <li>The number at the end goes in the white square. It can carry a modifier, like <code>8 + #</code>.</li>
  <li>A second line starting with <code>OR</code> or <code>THEN</code> adds a second check with a band between them:</li>
</ul>
<pre><code>Wisdom or Perception 6
THEN Strength or Melee 9</code></pre>
<p><strong>Check label</strong> is the text above the box. Empty uses the type's default (Check to Acquire, Check to Defeat...).</p>
<h3>Test the odds</h3>
<p>The box under the checks shows the chance to pass them. Type the dice a character would roll for each check, like <code>2d10+8+2</code>, and change the dice or the difficulty to see how the chance moves.</p>
<ul>
  <li>With <code>THEN</code>, the total is the chance to pass every check. With <code>OR</code>, it shows the best one.</li>
  <li><code>#</code> in a difficulty uses the adventure number you set in the box.</li>
  <li>The bar is green from 85%, yellow from 65%, orange from 40% and red below that. Gray means it can't be done with those dice.</li>
  <li>Powers on the card aren't counted.</li>
  <li>Dice are remembered per skill in this browser, so you can try the same character on other cards. They aren't saved with the set.</li>
</ul>
`,
  },
  {
    id: 'card-text',
    group: 'Cards',
    title: 'Formatting card text',
    html: html`
<p>Powers and the other long fields take simple markup:</p>
<table>
  <tr><th>Write</th><th>Get</th></tr>
  <tr><td><code>**bold**</code> / <code>*italic*</code></td><td>Bold / italic</td></tr>
  <tr><td><code># HEADING</code></td><td>A heading line inside the powers</td></tr>
  <tr><td><code>- item</code></td><td>Bullet</td></tr>
  <tr><td>blank line</td><td>New paragraph. More blank lines add more space, also at the end.</td></tr>
  <tr><td><code>---</code></td><td>Divider line</td></tr>
  <tr><td><code>[ ]</code></td><td>Feat check box</td></tr>
  <tr><td><code>[[entry-name]]</code></td><td>Number of a journal entry. Link the set to a journal under Set settings. A list opens when you type <code>[[</code> or <code>{{</code>.</td></tr>
  <tr><td><code>{{Keyword}}</code></td><td>A keyword from the linked journal, in capitals</td></tr>
</table>
<p>The text box grows into free space first; only then does the text shrink to fit. If text gets too small, shorten it or move some into flavor.</p>
<h3>Character skills</h3>
<p>One attribute per line with its die and feat labels, and its skills below it with a colon:</p>
<pre><code>Strength d8 +1 +2 +3
Melee: Strength +1
Dexterity d6 +1 +2</code></pre>
<p>Hand size and deck counts take a count, then the counts behind feat boxes: <code>5 6</code>. Proficiencies are comma separated; <code>[ ] Heavy Armor</code> gives a feat box.</p>
<h3>Linking a character</h3>
<p>Pick the same <strong>Character this card belongs to</strong> on a character's front, skills and role cards. Linked cards share their name and level: change it on one and the others follow. <strong>Link with the N other cards named ...</strong> links cards that already share the name. Under <strong>Cards of ...</strong> you can open the other cards, add a front, skills or role card (a new role starts from the skills card's hand size, proficiencies and powers), or link an existing card, which takes the character's name and level. <strong>Duplicate character</strong> copies all of its cards as a new character to start from; <strong>Delete character</strong> deletes all of them. A linked character prints as a character sheet.</p>
<p><strong>Balance</strong> under <strong>Cards of ...</strong> compares the linked cards with the rulebook's numbers for homemade characters: skill dice, skill modifiers, deck size, and skill, card and power feats. It's a guide; it doesn't change or block anything.</p>
<p>An alt role's front and its alt role cards link the same way under <strong>Alt role this card belongs to</strong>. They share only the name, and stay apart from characters.</p>
`,
  },
  {
    id: 'card-art',
    group: 'Cards',
    title: 'Card art',
    html: html`
<ul>
  <li>In the <strong>Art</strong> part of Edit card, drop an image file on the dashed box (or anywhere in the Art part), or click the box to choose one: it goes into the set's library and onto the card. Or type a library file name, or paste an <code>https://</code> link. The <strong>&times;</strong> clears it.</li>
  <li>Art always fills the art window. On second edition cards it sits on the card's paper, so see-through art looks printed on the card.</li>
  <li><strong>Scale</strong>, <strong>Move X/Y</strong> and <strong>Rotate</strong> position the art. <strong>Mirror</strong> flips it left to right. <strong>Reset</strong> puts it all back.</li>
  <li>On the preview, drag the art with any mouse button to move it, and hold <strong>Ctrl</strong> while turning the wheel to scale it.</li>
</ul>
<p>New images are scaled down to <strong>Max art size</strong> (Set settings) and saved as WebP. 2100 px covers a full card at 600 DPI.</p>
<p>The preview's <strong>show bleed + trim line</strong> shows what gets cut off when printing. Keep important parts inside the trim line.</p>
`,
  },
  {
    id: 'card-set-settings',
    group: 'Cards',
    title: 'Set settings',
    html: html`
<p>Under the preview. These apply to every card in the set. <strong>Set info</strong> in Edit card can give one card its own set name, icon or bottom line.</p>
<table>
  <tr><td>Set name</td><td>Printed in the set circle on every card.</td></tr>
  <tr><td>Set icon</td><td>A square image that replaces the name. Scale, move and rotate it to fit the circle.</td></tr>
  <tr><td>Set logo</td><td>First edition only. A wide image printed at the top instead of the set name. Scale, move and rotate it like the icon. Cards with their own set name or icon keep their name.</td></tr>
  <tr><td>Card template</td><td>How the cards look. <strong>PACG 2e</strong> uses the Pathfinder Infinite frames. <strong>Open 2e</strong> has the same layout with simple shapes and textured backgrounds, and can draw <a data-topic="card-types">your own types</a>. First edition sets have <strong>Open 1e</strong>, see <a data-topic="card-first-edition">First edition sets</a>.</td></tr>
  <tr><td>Journal</td><td>The journal that <code>[[entry]]</code> and <code>{{Keyword}}</code> in card text come from.</td></tr>
  <tr><td>Line at the bottom</td><td>The small line at the bottom of every card. Empty prints "This fan creation uses the Paizo Community Use Policy: paizo.com/licenses/communityuse". Tick <strong>no line at the bottom</strong> to print none; a card's own line still prints.</td></tr>
  <tr><td>show card numbers</td><td>Prints number / total, from the order in the list.</td></tr>
  <tr><td>double-sided characters</td><td>Prints linked character cards back to back like the real ones: front with skills, two roles per card (an odd role gets the card back), alt front with alt role. Works in both PDFs. Off by default.</td></tr>
  <tr><td>card backs</td><td>Adds back pages to the sheet PDF. Off by default. Empty image uses the standard card back.</td></tr>
  <tr><td>override card size</td><td>Default is poker size with 3 mm bleed at 300 DPI. Change only if your printer needs it.</td></tr>
</table>
`,
  },
  {
    id: 'card-languages',
    group: 'Cards',
    title: 'Languages',
    html: html`
<p>A set can have its cards in more than one language. The English cards are the original. A language only holds words, so a translated card always has the same traits, checks and numbers.</p>
<ol>
  <li>Click <strong>Language</strong> in the second bar of the toolbar, then <strong>Add language</strong>. Type any name.</li>
  <li>Pick a card. The English text is above each field; type the translation below it.</li>
  <li>Switch back to English in the same menu to change the cards themselves.</li>
</ol>
<ul>
  <li><strong>Traits, skills and words on the frame</strong> are translated once for the whole set. They're under the card's texts, in <strong>Traits</strong>, and in <strong>Words</strong>.</li>
  <li>Anything you leave empty prints in English.</li>
  <li><strong>The English text changed</strong> means the card was edited after you translated it. Update the translation, or click <strong>Still right</strong>.</li>
  <li><strong>Numbers differ</strong> means a number or a die isn't the same as in English. It's only a hint.</li>
  <li><strong>Check translations</strong> shows what's missing in every language before you print. Click a number to see those cards or words. If a word is the same in both languages, type it in to mark it as done.</li>
</ul>
<p>To print or export a language, pick it under <strong>Print in</strong>. See <a data-topic="card-export">Printing and export</a>.</p>
<p>A set file and a backup hold every language. Copying cards from another set brings their translations along. A CSV holds only the English cards.</p>
<p>On second edition cards, attribute names and the rows of a character's deck stay English. Storybooks and journals have no languages.</p>
`,
  },
  {
    id: 'card-export',
    group: 'Cards',
    title: 'Printing and export',
    html: html`
${shot('export-panel', 'The Export panel with bleed and copies options and the PNG and PDF buttons', 'The Export panel, under the preview on the Cards tab.')}
<table>
  <tr><td>PNG (this card)</td><td>The selected card as an image.</td></tr>
  <tr><td>PNG zip (all)</td><td>Every card as images, in a zip.</td></tr>
  <tr><td>PDF, 1 card / page</td><td>For print shops that want one card per page.</td></tr>
  <tr><td>3x3 print sheet</td><td>Nine cards per page on A4 or Letter with cut marks, for home printing. Set the gap between cards, and bleed on the sheet.</td></tr>
  <tr><td>Character sheets</td><td>One A4 or Letter page per linked character: the front's deck list, description and art, the skills card, and 2 roles. More roles go on extra pages; alt roles get a page of their own. Text shrinks to fit. Download or print the selected card's character, or all of them at once.</td></tr>
</table>
<ul>
  <li><strong>Print in</strong> shows up when the set has <a data-topic="card-languages">languages</a>. It picks the language for every export, and tells you if something isn't translated yet.</li>
  <li><strong>include bleed</strong> adds the bleed area to PNGs and the card PDF. Off by default; print shops usually want it on.</li>
  <li><strong>repeat by copies</strong> prints each card as many times as its Copies field. Off by default. Both settings are saved with the set.</li>
  <li>In the PDFs, cards with something on the back come first, each page followed by its back page. One-sided cards come after them, without back pages. The line under the button says which pages to print double-sided; printing the whole file double-sided would put one-sided cards on each other's backs.</li>
  <li>With <strong>card backs</strong> on, the sheet PDF puts a mirrored back page after each front page. Print double-sided, flip on the long edge. Sideways cards get their back turned upside down on the sheet, so the cut card turns left to right like a book page.</li>
</ul>
`,
  },
  {
    id: 'card-csv',
    group: 'Cards',
    title: 'CSV and spreadsheets',
    html: html`
<p>Write cards in a spreadsheet and import them in one go.</p>
<ol>
  <li>Click <strong>Import</strong> &gt; <strong>Download CSV template</strong> for a file with every column and a few example rows.</li>
  <li>Fill it in, one card per row. Long text can have line breaks inside the cell.</li>
  <li><strong>Import</strong> &gt; <strong>Add cards</strong> keeps the cards already in the set, <strong>Replace all cards</strong> doesn't. A file with cards of the other edition is refused.</li>
</ol>
<p><code>type</code> must be one of the <a data-topic="card-types">card types</a>, like <code>weapon</code> or <code>story-bane</code>. Unknown types are reported after import. <code>back</code> is the name of the card to print on the back; add the type if two cards share the name: <code>Watchtower|location</code>. Traits are split by <code>;</code>. <code>image</code> is a library file name or a link.</p>
<p><strong>Save</strong> &gt; <strong>CSV</strong> writes the set back out, so you can round-trip through a spreadsheet. If the set has <a data-topic="card-languages">languages</a>, the file has an <code>id</code> column at the end; leave it as it is, so your translations find their cards again. CSV doesn't hold images; use <strong>Save</strong> &gt; <strong>Set file</strong> for a full backup.</p>
<p>Every column and its format: <a data-topic="card-file-format">Card file format</a>.</p>
`,
  },
  {
    id: 'card-file-format',
    group: 'Cards',
    title: 'Card file format',
    html: FILE_FORMAT_HTML,
  },
  {
    id: 'text',
    group: 'Writing pages',
    title: 'Text basics',
    html: html`
<p>Write paragraphs as plain text. A blank line starts a new paragraph. Lines next to each other are joined into one paragraph.</p>
<table>
  <tr><th>Write</th><th>Get</th></tr>
  <tr><td><code>**bold**</code></td><td><strong>bold</strong></td></tr>
  <tr><td><code>*italic*</code> or <code>_italic_</code></td><td><em>italic</em></td></tr>
  <tr><td><code>- item</code></td><td>a bullet list (one item per line)</td></tr>
  <tr><td><code>[ ]</code></td><td>an empty check box</td></tr>
  <tr><td><code>[x]</code></td><td>a checked box</td></tr>
  <tr><td><code>&lt;br&gt;</code></td><td>a line break inside a line or table cell</td></tr>
</table>
<p>For finer control over where lines and columns break, see <a data-topic="breaks">Line breaks and hyphens</a>.</p>
`,
  },
  {
    id: 'headings',
    group: 'Writing pages',
    title: 'Headings and pages',
    html: html`
<table>
  <tr><th>Write</th><th>Get</th></tr>
  <tr><td><code># Adventure 1: Ashes on the Road</code></td><td>The text in the red band at the top of the page. It stays on the next pages until you write another <code>#</code> line.</td></tr>
  <tr><td><code>## Scenario 1A: The Burning Mill</code></td><td>Scenario title.</td></tr>
  <tr><td><code>### Read the Following Aloud:</code></td><td>Red section heading.</td></tr>
  <tr><td><code>#### Adventure 1: Name [ ]N [ ]H [ ]L</code></td><td>Bold heading. Check boxes at the end line up on the right.</td></tr>
  <tr><td><code>\page</code></td><td>Start a new page. Put it on its own line.</td></tr>
</table>
<p>Pages don't break on their own in a storybook. If text runs past the bottom, a note tells you which page; add a <code>\page</code> or shorten it. Journals are different: entries flow onto pages by themselves.</p>
<pre><code>\page

# Adventure 1: Ashes on the Road

## Scenario 1A: The Burning Mill

### Read the Following Aloud:</code></pre>
`,
  },
  {
    id: 'columns',
    group: 'Writing pages',
    title: 'Columns',
    html: html`
<p><code>:::columns 2</code> ... <code>:::</code> puts its content in columns. Use 1 to 4. Text flows from one column to the next.</p>
<pre><code>:::columns 2
The road to Hollowmere smells of smoke long before the mill comes into view.

"They asked for the old ledger," the miller says.
:::</code></pre>
<p>To choose where the second column starts, put <code>\column</code> on its own line. Handy for a table on the left and a box on the right:</p>
<pre><code>:::columns 2
:::table Locations
| Base
1 | Mill
2 | Forest
:::

\column

:::box During This Scenario
Special rules.
:::
:::</code></pre>
<p><code>:::columns 2 keep</code> never splits a paragraph between two columns.</p>
`,
  },
  {
    id: 'breaks',
    group: 'Writing pages',
    title: 'Line breaks and hyphens',
    html: html`
<p>Paragraphs already avoid a lone line at the top of a column and a single word on the last line, where the browser supports it. When you need more control:</p>
<table>
  <tr><th>Write</th><th>Effect</th></tr>
  <tr><td>line ending in <code>\</code></td><td>Break the line there.</td></tr>
  <tr><td><code>lamp\ oil</code></td><td>Keep the two words on one line (non-breaking space).</td></tr>
  <tr><td><code>some\-thing</code></td><td>If the word must split, split only there, with a hyphen.</td></tr>
  <tr><td><code>\column</code></td><td>Jump to the next column inside <code>:::columns</code>.</td></tr>
  <tr><td><code>:::columns 2 keep</code></td><td>Never split a paragraph between columns.</td></tr>
  <tr><td><code>:::space 6</code></td><td>Add 6 mm of empty space (4 mm if no number).</td></tr>
</table>
<p>To pull up a short last line, see <a data-topic="spacing">Letter and word spacing</a>.</p>
`,
  },
  {
    id: 'spacing',
    group: 'Writing pages',
    title: 'Letter and word spacing',
    html: html`
<p>When a word is left alone on the last line, take a little space out of the text so it fits on the line above. Select some words, or put the cursor in a paragraph, and click <b>Letters -</b> or <b>Words -</b> until it looks right. <b>Letters +</b> and <b>Words +</b> add space. The buttons write the markup for you:</p>
<table>
  <tr><th>Write</th><th>Changes</th></tr>
  <tr><td><code>[smell of lamp oil]{letters=-2}</code></td><td>Only those words.</td></tr>
  <tr><td><code>The whole paragraph. {letters=-2}</code></td><td>The paragraph, list item or heading it ends.</td></tr>
  <tr><td><code>:::spacing letters=-2</code> ... <code>:::</code></td><td>All text inside. Select several paragraphs to get this one.</td></tr>
</table>
<p>Use <code>letters</code>, <code>words</code> or both: <code>{letters=-2 words=-4}</code>. Minus is tighter, plus is looser. Letters go up to 5 and words up to 10, and both can have decimals.</p>
<p>Extra space between words hardly shows in justified text, which stretches its gaps to fill the line anyway.</p>
<p>The spacing fits the text as it is now. After you edit the paragraph or change the page size, check it again.</p>
`,
  },
  {
    id: 'boxes',
    group: 'Writing pages',
    title: 'Boxes and bands',
    html: html`
<p>Blocks start with <code>:::name</code> and end with a line holding only <code>:::</code>. Text after the name is the title.</p>
<table>
  <tr><th>Tag</th><th>Looks like</th><th>Default title</th></tr>
  <tr><td><code>:::box Title</code></td><td>Framed box with a title bar.</td><td>During This Scenario</td></tr>
  <tr><td><code>:::setup</code></td><td>Band for setup instructions.</td><td>Setup</td></tr>
  <tr><td><code>:::reward Title</code></td><td>Reward band, text centered.</td><td>Reward</td></tr>
  <tr><td><code>:::note</code></td><td>Small italic note, no title.</td><td></td></tr>
</table>
<pre><code>:::box During This Adventure
The Harrow suit is Keys. Add 1d4 to Dexterity non-combat checks.
:::

:::reward Adventure Reward
Each character gets a hero point.
:::</code></pre>
<p>Blocks can sit inside other blocks, for example a box inside <code>:::columns</code>. Each one needs its own closing <code>:::</code>.</p>
`,
  },
  {
    id: 'tables',
    group: 'Writing pages',
    title: 'Tables',
    html: html`
<p><code>:::table Title</code> ... <code>:::</code>. One row per line, cells split by <code>|</code>.</p>
<pre><code>:::table Story Banes
**Villain** | &lt;&lt;Masked Arsonist&gt;&gt;
**Henchmen (Closing)** | &lt;&lt;Burning Wheel&gt;&gt;&lt;br&gt;&lt;&lt;Ash Cultist&gt;&gt;–Proxy A
:::</code></pre>
<h3>Extra header columns</h3>
<p>Anything after <code>|</code> in the title line becomes a narrow header column on the right. That's how the N / H / L check columns of a scenario list are made:</p>
<pre><code>:::table Complete These Scenarios in This Order: | N | H | L
**1A** | The Burning Mill *(page 4)*
**1B** | The Watchtower Cellar *(page 5)*
:::</code></pre>
<h3>Long cells</h3>
<ul>
  <li><code>&lt;br&gt;</code> breaks a line inside a cell.</li>
  <li>A line that starts with a space or tab continues the last cell of the row above.</li>
</ul>
<h3>Locations table</h3>
<p>A row starting with <code>|</code> leaves the first cell empty, which gives the Base label over the second column:</p>
<pre><code>:::table Locations
| Base
1 | Mill
2 | Forest
:::</code></pre>
`,
  },
  {
    id: 'images',
    group: 'Images and covers',
    title: 'Adding images',
    html: html`
<p>Three ways to add an image to a storybook or journal:</p>
<ul>
  <li>Drop image files onto the text area.</li>
  <li>Paste an image into the text area.</li>
  <li>Click <strong>+ Image</strong> above the text.</li>
</ul>
<p>The image is stored with the book and shows in the thumbnail strip. The first new image is placed at the cursor:</p>
<ul>
  <li>Cursor on an <code>:::art</code>, <code>:::cover</code> or <code>:::backcover</code> line: that line's image is swapped.</li>
  <li>Anywhere else: an <code>:::art name 70</code> line is added below.</li>
</ul>
<p>Click a thumbnail to place it the same way. Hover a thumbnail and click <strong>x</strong> to remove it.</p>
<p>Images are referred to by file name, like <code>mill.jpg</code>. Names are cleaned up and made unique when added. Images from the linked card set also work by name, and so do full <code>https://</code> links.</p>
<p>Large images are scaled down when added so the book stays small.</p>
`,
  },
  {
    id: 'art',
    group: 'Images and covers',
    title: 'Art and inline images',
    html: html`
<table>
  <tr><th>Write</th><th>Get</th></tr>
  <tr><td><code>:::art mill.jpg 85</code></td><td>Art strip 85 mm tall, cropped to fit. Across the page at page level, as wide as the column inside <code>:::columns</code>.</td></tr>
  <tr><td><code>:::art mill.jpg 85 wide</code></td><td>Same, but spans all columns.</td></tr>
  <tr><td><code>:::art mill.jpg</code></td><td>Default height, 85 mm.</td></tr>
  <tr><td><code>![Map](map.png)</code></td><td>Image in the text flow at its own shape, not cropped. On its own line.</td></tr>
</table>
<p><code>:::art</code> is a single line; it has no closing <code>:::</code>.</p>
<p>Low-ink preview and the low-ink PDF leave art and images out.</p>
`,
  },
  {
    id: 'covers',
    group: 'Images and covers',
    title: 'Covers',
    html: html`
<h3>Front cover</h3>
<p>Click <strong>Cover</strong> above the text, or write this at the very top:</p>
<pre><code>:::cover cover-art.jpg logo=my-logo.png
Storybook: The Ember Crown
A short Adventure Path for 1-4 characters
:::</code></pre>
<ul>
  <li>The image after <code>:::cover</code> fills the whole page. Leave it out for a plain red cover.</li>
  <li><code>logo=</code> is optional and goes at the top center. Use your own mark; the Pathfinder logo isn't drawn.</li>
  <li>The first line inside is the title in the gold plaque. Every next line is a subtitle line.</li>
  <li>The cover has no header band or page number. Anything else on that page is ignored, so follow it with <code>\page</code>.</li>
</ul>
<h3>Back cover</h3>
<p>Click <strong>Back cover</strong>, or write:</p>
<pre><code>:::backcover back-art.jpg
A few lines about the adventure.
:::</code></pre>
<p>The text is optional and goes in a parchment panel near the bottom; it can use any normal tags. The back cover is always the last page, wherever you write it.</p>
<h3>Making your own cover art</h3>
<ul>
  <li>Use a portrait image with the shape of the page: about 5.5 x 8.5 for half-letter, 148 x 210 for A5. Other shapes are cropped at the sides or top.</li>
  <li>Keep faces and important parts out of the bottom third; the title plaque sits there.</li>
  <li>Drop the image onto the <code>:::cover</code> line to swap it in.</li>
</ul>
<p>Journals take covers the same way.</p>
`,
  },
  {
    id: 'credits',
    group: 'Images and covers',
    title: 'Credits and licensed art',
    html: html`
<p>Click <strong>Credits</strong> above the text. It adds a page right after the cover, or as the first page if there is no cover, filled with examples. Change the ones you need and delete the rest. It's ordinary text: a <a data-topic="tables">table</a> for who made the book and a list for other people's work.</p>
<h3>Art under a license like CC BY</h3>
<p>Write one list line for each work:</p>
<pre><code>- *Title of the Work* by Author Name, example.com/work. CC BY 4.0, creativecommons.org/licenses/by/4.0. Cropped and recolored.</code></pre>
<p>CC BY asks for the author, where the work is from, the license with a link, and whether you changed it. Check the license of each work; some don't allow changes or selling.</p>
`,
  },
  {
    id: 'journal',
    group: 'Journal and links',
    title: 'Entries and numbers',
    html: html`
<p>A journal is a list of entries. Each one is written as:</p>
<pre><code>:::entry miller-thanks
The miller presses a sealed letter into your hand. Read [[sealed-letter]].
:::</code></pre>
<ul>
  <li>The name after <code>:::entry</code> is what you use to point at the entry. Letters, numbers, <code>-</code> and <code>_</code>, no spaces.</li>
  <li>Each entry gets a random number. The printed journal is sorted by number, so the entry after the one you read doesn't give the story away.</li>
  <li>A name made only of digits (<code>:::entry 12</code>) always keeps that number.</li>
  <li>Write entries in any order. Pages fill up on their own.</li>
  <li>Text outside entries (cover, how-to-use page) comes before the entries.</li>
</ul>
<h3>Settings above the preview</h3>
<table>
  <tr><td>Columns</td><td>How many columns of entries per page.</td></tr>
  <tr><td>Reshuffle</td><td>Deal all numbers again. Anything already printed will point to the wrong entries.</td></tr>
  <tr><td>lock numbers</td><td>Existing numbers never change; new entries get the next free number. Turn it on once you've printed or shared the journal.</td></tr>
</table>
`,
  },
  {
    id: 'refs',
    group: 'Journal and links',
    title: 'Journal references and choices',
    html: html`
<p><code>[[entry-name]]</code> prints the entry's number in bold. In the journal it points to its own entries. In a storybook it points to the linked journal: pick it under <strong>Journal</strong> above the preview.</p>
<p>Type <code>[[</code> and pick the entry from the list that opens. See <a data-topic="editor">The editor</a>.</p>
<pre><code>If you have {{Miller's Friend}}, read journal entry [[miller-thanks]].</code></pre>
<p>A name that doesn't exist shows as <code>name?</code> in red and gets a note above the pages.</p>
<h3>Choices</h3>
<p><code>:::choices</code> lists options with dotted leaders to the number, one per line as <code>text -&gt; entry-name</code>:</p>
<pre><code>:::choices
If you won -&gt; mill-saved
If you lost -&gt; mill-lost
:::</code></pre>
<h3>Sections inside a storybook</h3>
<p><code>:::section name</code> ... <code>:::</code> makes a numbered paragraph inside the storybook itself, for books that don't use a separate journal. <code>[[name]]</code> finds it the same way.</p>
<h3>On cards</h3>
<p>Card text can use <code>[[entry-name]]</code> too. Link the card set to the journal in the Cards tab (export panel, <strong>Journal</strong>).</p>
`,
  },
  {
    id: 'keywords',
    group: 'Journal and links',
    title: 'Keywords',
    html: html`
<p>Keywords are things the players learn or earn, crossed off on a sheet and checked later.</p>
<h3>1. List them in the journal</h3>
<pre><code>:::keywords
Miller's Friend
Ash-Marked
:::</code></pre>
<p>One per line. The journal prints them as a keyword sheet with check boxes after the entries.</p>
<h3>2. Give one</h3>
<pre><code>:::gain Miller's Friend</code></pre>
<p>Prints a "Gain the keyword" line. Single line, no closing <code>:::</code>.</p>
<h3>3. Check for one</h3>
<pre><code>:::choices
If you have {{Miller's Friend}} -&gt; miller-thanks
Otherwise -&gt; road-north
:::</code></pre>
<p><code>{{Keyword}}</code> prints the keyword anywhere: journal, linked storybook, cards linked to the journal. Upper/lower case doesn't matter. A keyword not on the list shows in red with a note.</p>
<p>Type <code>{{</code> and pick the keyword from the list that opens. See <a data-topic="editor">The editor</a>.</p>
<p>In the <a data-topic="reader">reader</a>, click a keyword on the sheet to cross it off. Crosses are remembered until you clear them.</p>
`,
  },
  {
    id: 'cards',
    group: 'Journal and links',
    title: 'Card links in text',
    html: html`
<p><code>&lt;&lt;Card name&gt;&gt;</code> names a card. It prints as the plain name, but the app knows which card it is.</p>
<p>Type <code>&lt;&lt;</code> and pick the card from the list that opens. It adds the type for you when cards of different types share the name. See <a data-topic="editor">The editor</a>.</p>
<ul>
  <li>Pick the card set under <strong>Cards</strong> above the preview. <strong>Auto</strong> uses the set linked to the same journal.</li>
  <li>In the preview, hover a name to see the card; click it to open the card for editing. <strong>Back to...</strong> in the Cards tab brings you back.</li>
  <li>If cards of different types share a name, pick one with <code>&lt;&lt;Name|story bane&gt;&gt;</code> or <code>&lt;&lt;Edda Thorn|Character Front&gt;&gt;</code>.</li>
</ul>
<h3>Cards list</h3>
<p>Above the pages, <strong>Cards</strong> lists every card the text names, grouped by where they're named. Cards that aren't made yet come first with a <strong>Create</strong> button, which adds the card with that name and type to the set and opens it. Filter by type with the chips.</p>
<p>Good way to plan an adventure: write the storybook with <code>&lt;&lt;names&gt;&gt;</code> first, then work through the "not made yet" list.</p>
`,
  },
  {
    id: 'layout',
    group: 'Storybook output',
    title: 'Layout and page size',
    html: html`
<table>
  <tr><td>Layout: Single</td><td>Same margins on both sides, header band and page number on every page. Best for reading on screen or one-sided printing.</td></tr>
  <tr><td>Layout: Booklet</td><td>Wider margin on the binding side, mirrored left and right. Header only on right-hand pages. Preview shows two-page spreads.</td></tr>
  <tr><td>Page size</td><td>Half-letter (like the printed storybooks), A5, Letter or A4.</td></tr>
  <tr><td>Colors</td><td>Page band, headings, box bars, banner bars, box fill and paper. Pick a preset, then change single colors if you like; picking a preset replaces all six. <strong>Save as preset</strong> keeps your own colors under Your presets, in this browser, for all your storybooks and journals. Each storybook and journal has its own. Reset to default clears them. Low ink ignores them.</td></tr>
  <tr><td>low-ink preview</td><td>Shows the page as the low-ink PDF prints it.</td></tr>
</table>
<p>Folded booklets need a page count that's a multiple of 4. The preview tells you when it isn't. Blank pages aren't added for you; add <code>\page</code> lines to make them, or let your booklet printing tool do it.</p>
`,
  },
  {
    id: 'reader',
    group: 'Storybook output',
    title: 'Reader',
    html: html`
<p><strong>Read</strong> above the preview opens the book full screen, one page at a time, like playing from it at the table.</p>
<table>
  <tr><th>Do</th><th>To</th></tr>
  <tr><td>Arrow keys, Page Up/Down, Space, swipe, or click the left/right edge</td><td>Turn pages</td></tr>
  <tr><td>Home / End</td><td>First / last page</td></tr>
  <tr><td>Click an entry number</td><td>Jump to that entry, also in the linked journal</td></tr>
  <tr><td>Backspace or <strong>Back to...</strong></td><td>Return to where you jumped from</td></tr>
  <tr><td>Click a keyword on the sheet</td><td>Cross it off</td></tr>
  <tr><td>Escape</td><td>Close</td></tr>
</table>
`,
  },
  {
    id: 'pdf',
    group: 'Storybook output',
    title: 'PDF export',
    html: html`
<ul>
  <li><strong>PDF</strong> saves every page as you see it in the preview, one page per PDF page, at the chosen page size.</li>
  <li><strong>Low-ink PDF</strong> leaves out art and heavy color, for home printers.</li>
</ul>
<p>The PDF holds pages in reading order. For a folded booklet, print it with your printer's booklet option or an imposition tool.</p>
<p>Fix the notes above the pages first; missing references print as <code>name?</code>.</p>
`,
  },
  {
    id: 'reference',
    group: 'Reference',
    title: 'All tags',
    html: html`
<h3>Pages and text</h3>
<table>
  <tr><td><code># Text</code></td><td>Header band text</td></tr>
  <tr><td><code>##</code> / <code>###</code> / <code>####</code></td><td>Scenario title / red heading / bold heading with right-aligned <code>[ ]</code> boxes</td></tr>
  <tr><td><code>\page</code></td><td>New page</td></tr>
  <tr><td><code>\column</code></td><td>Next column</td></tr>
  <tr><td>line ending <code>\</code></td><td>Line break</td></tr>
  <tr><td><code>\ </code> / <code>\-</code></td><td>Non-breaking space / hyphen point</td></tr>
  <tr><td><code>**b**</code> <code>*i*</code> <code>- </code> <code>[ ]</code> <code>[x]</code> <code>&lt;br&gt;</code></td><td>Bold, italic, list, box, checked box, line break</td></tr>
</table>
<h3>Blocks (closed by <code>:::</code>)</h3>
<table>
  <tr><td><code>:::columns 2 [keep]</code></td><td><a data-topic="columns">Columns</a></td></tr>
  <tr><td><code>:::spacing letters=-2 words=-4</code></td><td><a data-topic="spacing">Letter and word spacing</a></td></tr>
  <tr><td><code>:::box Title</code> <code>:::setup</code> <code>:::reward</code> <code>:::note</code></td><td><a data-topic="boxes">Boxes and bands</a></td></tr>
  <tr><td><code>:::table Title | N | H | L</code></td><td><a data-topic="tables">Tables</a></td></tr>
  <tr><td><code>:::choices</code></td><td><a data-topic="refs">Choices</a></td></tr>
  <tr><td><code>:::cover art logo=x</code> <code>:::backcover art</code></td><td><a data-topic="covers">Covers</a></td></tr>
  <tr><td><code>:::entry name</code> <code>:::section name</code></td><td><a data-topic="journal">Entries</a></td></tr>
  <tr><td><code>:::keywords</code></td><td><a data-topic="keywords">Keywords</a></td></tr>
</table>
<h3>Single lines (no closing)</h3>
<table>
  <tr><td><code>:::art name.jpg 85 [wide]</code></td><td><a data-topic="art">Art</a></td></tr>
  <tr><td><code>:::gain Keyword</code></td><td><a data-topic="keywords">Gain a keyword</a></td></tr>
  <tr><td><code>:::space 6</code></td><td>Empty space in mm</td></tr>
  <tr><td><code>![alt](name.png)</code></td><td>Inline image</td></tr>
</table>
<h3>Links</h3>
<table>
  <tr><td><code>[[entry-name]]</code></td><td>Entry number</td></tr>
  <tr><td><code>{{Keyword}}</code></td><td>Keyword</td></tr>
  <tr><td><code>&lt;&lt;Card name|type&gt;&gt;</code></td><td>Card, type optional</td></tr>
</table>
`,
  },
]

export const HELP_GROUPS = [...new Set(HELP_TOPICS.map((t) => t.group))]
