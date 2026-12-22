# Changelog

## [Unreleased]

## [0.41.0] - 2026-12-22

### Added
- The top bar shows today's date in Golarion's calendar, with any holidays that fall on it.
- Click the date to see today's and upcoming Golarion holidays, linked to PathfinderWiki.

### Changed
- Help and Theme moved to the right end of the top bar, next to the date.

## [0.40.1] - 2026-12-21

### Changed
- The New set dialog says you can switch the card template anytime in Set settings.

## [0.40.0] - 2026-12-21

### Fixed
- The cards screen fits windows 1024 px wide, like landscape tablets and small laptops, without scrolling sideways. The card preview shrinks to fit.

## [0.39.2] - 2026-12-21

### Fixed
- Double-sided PDFs: the back of a sideways card (1e characters and roles, bane rosters, trackers) is now turned so the cut card flips left to right like a book page, not top over bottom.

## [0.39.1] - 2026-12-21

### Fixed
- First edition character skills side: art with a transparent background no longer runs over the green border at the bottom.

## [0.39.0] - 2026-12-20

### Added
- First edition sets can have a set logo: a wide image printed at the top instead of the set name. Scale, move and rotate it in Set settings.

### Changed
- First edition boon and bane art now starts at the top of the card, behind the set name bar. Move the art down to keep the bar clear. Art you already placed may need a nudge.

## [0.38.1] - 2026-12-20

### Changed
- Card name, type and level on 2e cards have a thin black outline instead of a shadow, with a heavier one on the level, like printed cards.
- 2e trait text is a bit bigger and the traits box sits lower, closer to printed cards.

## [0.38.0] - 2026-12-19

### Added
- Move art by dragging it on the preview with any mouse button, and scale it with Ctrl + mouse wheel.

## [0.37.0] - 2026-12-18

### Added
- Drop an image on the Art part of Edit card to use it as art, or click the dashed box to pick a file.
- Mirror flips the art left to right. Reset turns it off. In CSV it's the `image_mirror` column.

## [0.36.0] - 2026-12-18

### Added
- Help has a page for each topic, with screenshots. Card fields starts with a card whose parts are numbered and matched to the fields that fill them.

## [0.35.0] - 2026-12-18

### Added
- Help is also a web page at editor.pacg.fans/help, so you can link to a topic or find it in a search. "Open as page" in Help opens the topic you're reading.

## [0.34.1] - 2026-12-18

### Changed
- Edit card groups the art fields under "Art" and the card's own set name, icon and bottom line under "Set info", each with a short note on what it's for.

## [0.34.0] - 2026-12-18

### Added
- An X in the Art field clears the art.

### Changed
- Art always fills its window. The Fit choice is gone; use Scale, Move and Rotate instead. Cards set to Contain now show as cropped; scale them down to get the old look back.
- Art on second edition cards always sits on the card's paper, so see-through art never leaves a hole. The "on paper" checkbox is gone.
- The art Reset button sits with its sliders, apart from the set fields.

## [0.33.0] - 2026-12-18

### Changed
- Open 2e boxes look closer to the PACG 2e template: traits, check, flavor, hour and table boxes cast a soft shadow, and traits, flavor and hour boxes shade toward their edges like the real cards.

## [0.32.0] - 2026-12-18

### Added
- Help: "Card file format" lists every CSV column and JSON key with its format, the card types that use it and an example, how to add translations, plus all card types and JSON samples you can import.

## [0.31.4] - 2026-12-18

### Fixed
- Custom card types can be translated: their name, check label and Powers show up under "Printed on the frame" and in Words, in first and second edition sets.

## [0.31.3] - 2026-12-18

### Fixed
- Check translations counts the missing frame words of first edition sets.

## [0.31.2] - 2026-12-18

### Fixed
- First edition cards can be translated in full: card types, check labels, Powers, location, scenario and character labels can now be translated under "Printed on the frame" and in Words.

## [0.31.1] - 2026-12-17

### Fixed
- Adding cards from a set file no longer drops the set's own card types.

## [0.31.0] - 2026-12-17

### Added
- Open 2e and Open 1e sets can have their own card types, like the traders, ships and mythic paths of the 1e expansions. Add them under Types in the set bar: a name, a color and a layout (boon, bane, support, or a sideways tracker with a list to check off). Types can be copied from another set, and come along when you copy cards.

### Changed
- New set... asks for the edition and the card template in one dialog.
- Sets with their own types can't be opened by older versions of the app.

## [0.30.1] - 2026-12-17

### Fixed
- Open 2e locations with two traits and a special trait no longer have a gap in the traits box.
- Empty deck size cells on 2e locations show 0.

## [0.30.0] - 2026-12-17

### Changed
- The Open 2e template now has textured backgrounds and parchment behind the art.

## [0.29.1] - 2026-12-17

### Fixed
- In a translated set, a trait named Constructor no longer breaks its card, and words with accents count as the same word however they were typed or pasted.

## [0.29.0] - 2026-12-17

### Added
- Sets can have their cards in more than one language. Add one under Language in the set bar, see what's missing with Check translations, and pick the language under Print in when you export.

## [0.28.0] - 2026-12-17

### Added
- Storybooks and journals: the Credits button adds a page after the cover for who made the book and for art under licenses like CC BY, with examples to fill in. New copies of the Ember Crown demo storybook have one too.

## [0.27.4] - 2026-12-17

### Added
- Links to the app now show a title, description and picture when you paste them in Discord and other chats.

## [0.27.3] - 2026-12-17

### Added
- About now links to the source code on GitHub, where you can also report bugs.

## [0.27.2] - 2026-12-17

### Changed
- The default line at the bottom of cards is now Paizo's Community Use line instead of "Made with editor.pacg.fans". Sets that left the line empty get the new one.

## [0.27.1] - 2026-12-17

### Changed
- Set settings are easier to read: the icon sliders sit under the set icon, the bottom line and card numbers are together, and the card back has its own group.

## [0.27.0] - 2026-12-17

### Added
- Set settings: "no line at the bottom" prints cards without the small line at the bottom. A card's own line still prints.

### Changed
- The default line at the bottom of cards is now "Made with editor.pacg.fans" instead of the Pathfinder Infinite license line. Sets that left the line empty get the new one.

## [0.26.4] - 2026-12-17

### Fixed
- Importing a CSV or JSON with cards of the other edition is now refused, instead of adding cards that can't be drawn.

## [0.26.3] - 2026-12-17

### Changed
- The app is now called PACG Card Creator, since it makes first edition cards too.

## [0.26.2] - 2026-12-17

### Changed
- Opening a set file moved from the set menu to Import > Set file.
- Card list: "Import..." is now "Copy from another set...", and lists only sets of the same edition.
- Card list: "Dup" and "Del" are now "Duplicate" and "Delete".

## [0.26.1] - 2026-12-17

### Changed
- The selected set and the card list also show which edition the set is for.

### Fixed
- First edition cards: the set name has an outline, so it's easy to read over the border.
- First edition cards: the type and check boxes now touch the right border, like on the real cards.

## [0.26.0] - 2026-12-17

### Added
- First edition demo: a set with an example of every first edition card type. Add it from the set menu.
- The set menu shows which edition each set is for.

## [0.25.0] - 2026-12-17

### Added
- First edition sets: pick "New first edition set" in the set menu to make cards that match PACG 1e. All the card types are there: boons, banes, loot, locations, scenarios, adventures, Adventure Paths, characters, roles and tokens.
- Locations, scenarios, adventures and Adventure Paths in first edition sets get a back side that prints behind the front.
- Card template in Set settings: for 2e sets, pick between the PACG 2e frames and Open 2e, the same layout drawn with simple shapes.

## [0.24.0] - 2026-12-17

### Added
- Back up everything in one file and restore it, for example on another computer.

## [0.23.0] - 2026-12-17

### Added
- If a set, storybook or journal won't open, you can download its data or delete just that one.

## [0.22.4] - 2026-12-17

### Added
- The app tells you when a set was made by a newer version, instead of opening it with parts missing.

## [0.22.3] - 2026-12-17

### Fixed
- Storybooks and journals that can't be opened are no longer replaced with blank ones.

## [0.22.2] - 2026-12-17

### Fixed
- One broken set no longer stops the whole app from opening.

## [0.22.1] - 2026-12-17

### Changed
- Help explains the new suggestions in the journal entry, keyword and card link topics, and in the Syntax list under the editor.

## [0.22.0] - 2026-12-17

### Added
- Suggestions while you type: `[[`, `{{` and `<<` open a list of journal entries, keywords or cards to pick from. The Journal ref, Use keyword and Card buttons open it too.

## [0.21.2] - 2026-12-16

### Changed
- Journal entries and keywords that don't exist now stand out in red on cards.

## [0.21.1] - 2026-12-16

### Changed
- Clearer wording in About on whether the browser will keep your work.

## [0.21.0] - 2026-12-16

### Added
- The app asks your browser to keep your work even if your disk gets full.
- About shows how much space your work takes up and if the browser will keep it.

## [0.20.0] - 2026-12-16

### Changed
- Storybooks and journals with lots of art open faster, use less memory and no longer freeze while you type.

## [0.19.0] - 2026-12-16

### Changed
- Sets with lots of art open faster, use much less memory and no longer slow down while you type.

## [0.18.1] - 2026-12-16

### Fixed
- Editing cards in big sets no longer freezes the page.

## [0.18.0] - 2026-12-16

### Added
- Letter and word spacing in storybooks and journals, to pull up a word left alone on the last line. Select some words or put the cursor in a paragraph and use the new Letters and Words buttons.

### Changed
- Tidier read-aloud text in the Ember Crown demo storybook. Add the demo again to get it.

### Fixed
- The storybook and journal preview no longer jumps to the last page when you use the buttons above the text.

## [0.17.0] - 2026-12-16

### Added
- Overview of a set: cards per type and level, the skills your checks ask for, and how hard they are.

### Changed
- New cards start at level 0 instead of 1.

## [0.16.0] - 2026-12-16

### Added
- Traits are now picked from a searchable list, and each set has a trait dictionary with your own notes.

### Changed
- The toolbar is simpler: one line for the open set, storybook or journal, with the rest in menus.

## [0.15.0] - 2026-12-16

### Added
- Test the odds, under the Check field: type the dice a character would roll, like `2d10+8+2`, and see the chance to pass each check and all of them together.

## [0.14.1] - 2026-12-16

### Fixed
- The Colors menu above the storybook and journal preview no longer runs off the screen.

## [0.14.0] - 2026-12-16

### Added
- Dark mode. Theme in the toolbar has Auto, Light and Dark; Auto follows your system.

### Changed
- New look in Pathfinder green. Cards, storybooks, journals and PDFs look the same as before.

## [0.13.5] - 2026-12-16

### Added
- Blocks in the storybook and journal editor are colored in matching pairs, and each closing `:::` says what it closes.

## [0.13.4] - 2026-12-16

### Changed
- The status bar at the bottom counts up while a PDF or PNG zip is being made, like "Grid PDF: 12 of 48".

## [0.13.3] - 2026-12-16

### Changed
- Card PDFs are about a quarter smaller.

## [0.13.2] - 2026-12-16

### Added
- Help has a Proxies page: how proxy letters and numbers work, and how many to make for your number of players.

### Changed
- Scenario 2B of the Ember Crown demo has no villain: you win by closing all locations. Add the demo again to get it.

### Fixed
- The Ember Crown demo has four Ember Henchman proxies, A1 to A4, instead of one, and explains when to use them. Add the demo again to get them.

## [0.12.0] - 2026-12-16

### Added
- Color presets for storybooks and journals: pick one of 12 ready-made color sets in the Colors menu above the preview, including blue and green versions of the default red.
- Save your own colors as a preset and use them in all your storybooks and journals. Presets are saved in your browser.

## [0.11.1] - 2026-12-16

### Fixed
- The Ember Crown demo prints its bane roster on the back of Signs of the Ash instead of as a separate card. Add the demo again to get it, or pick the roster under "Back of this card" in your copy.

## [0.11.0] - 2026-12-16

### Added
- Search in Help: type a word or a tag to find the topics that mention it. Opening a result highlights the matches on the page.

## [0.10.1] - 2026-12-16

### Changed
- Questions like delete, clear, new and rename show in the app's own dialogs instead of the browser's pop-ups, which a browser could stop showing.

### Fixed
- The delete buttons for characters and cards are readable again. 0.10.0 changed their colors by mistake.

## [0.10.0] - 2026-12-16

### Added
- Reset button next to Help: deletes everything the app has saved in your browser and brings back the demo content, for when something breaks or you want to start over. It asks first; back up your sets, storybooks and journals before you use it.

## [0.9.0] - 2026-12-16

### Added
- Back of this card: pick another card in the set to print on a card's back, like a location that flips into a new one when it closes. Search by name, type or trait in Edit card. Both card PDFs print the two as one double-sided card.
- Balance check for linked characters: compares your character with the rulebook's numbers for homemade characters. Find it under "Cards of ..." in Edit card.
- Location deck lists show the total for each size, with the rulebook's typical sizes next to it.
- The Ember Crown demo has a flipping location: close the Watchtower and it turns into the Watchtower Cellar.

### Changed
- Card PDFs where only some cards have a back put the double-sided pages first and the one-sided ones after. The Export panel says which pages to print double-sided.
- The type picker has a Support cards group for cohorts, supporters, scourges, wildcards and bane rosters.
- The card list filter finds types by their full name too, like "story bane".
- Both demos follow the 2e rulebook more closely. Add them again to get the new version; your existing copies stay, apart from three generic demo cards that get the new wording if you haven't edited them.

### Fixed
- Double-sided characters: printing the 3x3 sheet could put cards on the wrong backs when only some sheets had back pages.
- Double-sided characters: the 1 card per page PDF no longer has a blank page after every one-sided card.

## [0.8.0] - 2026-12-15

### Added
- Double-sided characters option for card PDFs: linked cards print back to back like the real ones. Front with skills, two roles per card (an odd last role gets the card back), alt front with alt role. The 3x3 sheet mirrors the back pages for long-edge flipping; the 1 card per page PDF puts a back page after every card.

## [0.7.0] - 2026-12-15

### Added
- Alt roles link like characters: an alt role's front and its alt role cards group together, show as a tree in the card list, and can be duplicated or deleted as one.
- Alt roles get their own character sheet page.
- Character sheets: Download all and Print all put every character and alt role of the set in one PDF.
- Generated PDFs say they were made with editor.pacg.fans.

### Changed
- Exported files are named after the set, the kind of export and the paper, e.g. my-set-characters-a4-all.pdf or my-set-cards-a4-3x3.pdf.

## [0.6.0] - 2026-12-15

### Added
- Character sheets: print a character on one A4 or Letter page, like Paizo's printable sheets, with the front, skills, two roles and the front's art. Find it under Export > Character sheets.
- Linked characters: link a character's front, skills and role cards under "Character this card belongs to" in Edit card. Linked cards share name and level and show as a tree in the card list.
- Add a role card to a character, link an existing card to it, or duplicate or delete a whole character in one step. New role cards start from the skills card's powers.
- Right-click a card in the list to duplicate, move or delete it.
- The Ember Crown demo's Edda Thorn has a second role, Huntmaster of Hollowmere.

### Changed
- The buttons, sort and filter above the card list stay in place while you scroll the list.
- Demo characters in your existing demo sets are linked when you open them.

## [0.5.7] - 2026-12-15

### Changed
- New sets print without card backs. Tick "card backs" to add them to the sheet PDF.

## [0.5.6] - 2026-12-15

### Changed
- Export: "include bleed" and "repeat by copies" now start off and are remembered per set.

## [0.5.5] - 2026-12-15

### Changed
- Demo checks read "5 + #" instead of "5+#".

## [0.5.4] - 2026-12-15

## [0.5.3] - 2026-12-15

### Added
- Storybook and journal colors: pick your own page band, headings, box bars, banner bars, box fill and paper instead of the default red.

## [0.5.2] - 2026-12-15

### Fixed
- Storybook no longer warns that text runs past the bottom of a page on a first visit when it fits.

## [0.5.1] - 2026-12-15

### Added
- Help now explains the Cards tab too: card types, fields, checks, text formatting, art, set settings, printing and CSV.

## [0.5.0] - 2026-12-15

### Added
- Help: the Help button next to the tabs explains every storybook and journal tag, how to make covers, journal numbers, keywords, card links, the reader and PDF export.

## [0.4.2] - 2026-12-15

### Changed
- Support for new markup in storybook: A line ending in \ forces a line break. `lamp\ oil` is a non-breaking space, so those two words always stay on the same line. `some\\-thing` is a soft hyphen: if the word has to split, it can only split there. `:::columns 2 keep` never splits a paragraph between columns.
- Demo adventure has more real-life examples for henchmen.

## [0.4.0] - 2026-12-15

### Added
- The app now starts with demo content: The Ember Crown, a short adventure with its cards, storybook and journal linked together, plus a generic set with a sample of every card type. Play around with them or use them as a base for your own.

## [0.3.3] - 2026-12-15

### Added
- First version.
