import type { Card } from '../types'

export interface CardField {
  column: string
  key: keyof Card
  what: string
  example: string
  json?: string
  types?: string[]
}

const BOONS = ['weapon', 'spell', 'armor', 'item', 'ally', 'blessing']
const BANES = ['monster', 'barrier', 'story-bane', 'henchman-1e', 'villain-1e', 'scourge']
const SUPPORT = ['cohort', 'supporter']
const CHARACTERS = ['character-front', 'character-skills', 'character-role', 'character-role-alt', 'character-role-alt-front', 'token', 'token-back']
const STORY = ['scenario', 'scenario-back', 'adventure', 'adventure-path']

export const CARD_FIELDS: CardField[] = [
  { column: 'name', key: 'name', what: 'Card name. Linked character cards share it.', example: 'Longsword' },
  { column: 'type', key: 'type', what: 'Card type id or name, see the list below. Case and spaces don\'t matter: <code>Story Bane</code> works too.', example: 'spell' },
  { column: 'level', key: 'level', what: 'Level or adventure number. First edition uses <code>B</code>, <code>C</code>, <code>P</code> or a number.', example: '3' },
  { column: 'traits', key: 'traits', what: 'Traits, split by <code>;</code>.', example: 'Sword; Melee; Slashing', json: '["Sword", "Melee", "Slashing"]' },
  { column: 'special_traits', key: 'specialTraits', what: 'Second edition bars above the traits, like Loot or Trigger, split by <code>;</code>. A hex color after the name sets the bar color.', example: 'Loot; Trigger #b5651d', json: '[{ "name": "Loot" }, { "name": "Trigger", "color": "#b5651d" }]', types: [...BOONS, ...BANES, ...SUPPORT] },
  { column: 'check_label', key: 'checkLabel', what: 'Text above the check. Empty: the default for the type, like Check to Acquire.', example: 'Check to Recharge', types: [...BOONS, ...BANES, ...SUPPORT] },
  { column: 'check', key: 'check', what: 'The check, one per line: skills joined by <code>or</code>, then the difficulty. A second line can start with <code>OR</code> or <code>THEN</code>. <code>None</code> for no check.', example: 'Strength or Melee 8\\nTHEN Wisdom 6', types: [...BOONS, ...BANES, ...SUPPORT] },
  { column: 'powers', key: 'powers', what: 'Main text: powers, During This Scenario, text under a roster and so on. <a data-topic="card-text">Card text</a> lists the formatting.', example: 'For your combat check, reveal to use **Strength** + 1d8.\\n\\nRecharge to add 1d4.' },
  { column: 'flavor', key: 'flavor', what: 'Flavor text. Description on a character front, role text on a role, biography on a token back.', example: 'Forged in the fires of Kaer Maga.' },
  { column: 'hour', key: 'hour', what: 'When this is the hour text on second edition blessings.', example: 'Each character may recharge a card.', types: ['blessing'] },
  { column: 'subtype', key: 'subtype', what: 'Kind of card: <code>Monster</code> or <code>Barrier</code> for story banes and first edition henchmen and villains, the boon type for loot, the column heading on a tracker.', example: 'Barrier', types: ['story-bane', 'henchman-1e', 'villain-1e', 'loot'] },
  { column: 'at_this_location', key: 'atLocation', what: 'At This Location section.', example: 'When you explore, you may first examine the top card.', types: ['location', 'location-back'] },
  { column: 'to_close', key: 'toClose', what: 'To Close or To Guard section; When Closing in first edition.', example: 'Succeed at a Perception 6 check.', types: ['location', 'location-back'] },
  { column: 'when_closed', key: 'whenClosed', what: 'When Closed section; When Permanently Closed in first edition.', example: 'Each character may heal 1 card.', types: ['location', 'location-back'] },
  { column: 'villain', key: 'villain', what: 'Villain of a scenario. Commas between several, empty for none.', example: 'Ogre Boss', types: ['scenario'] },
  { column: 'list', key: 'list', what: 'One entry per line: henchmen of a scenario, locations on its back, scenarios of an adventure, adventures of a path, names on a tracker (<code>[x]</code> = already checked).', example: 'Goblin Raider\\nGoblin Commando', types: [...STORY] },
  { column: 'reward', key: 'reward', what: 'Reward text.', example: 'Each character gains a skill feat.', types: ['scenario', 'adventure', 'adventure-path'] },
  { column: 'deck_list', key: 'deck', what: 'Cards dealt to the location: type, then counts for small/medium/large, split by <code>;</code>. One number in first edition.', example: 'Monster 2/3/4; Barrier 1/2/3; Blessing 1/2/2', json: '{ "monster": ["2", "3", "4"], "barrier": ["1", "2", "3"], "blessing": ["1", "2", "2"] }', types: ['location'] },
  { column: 'favored_card', key: 'favoredCard', what: 'Favored card type.', example: 'Blessing', types: ['character-front'] },
  { column: 'character_deck', key: 'characterDeck', what: 'Deck list: type, count, then counts behind feat boxes, split by <code>;</code>.', example: 'Weapon 2 3; Armor 1; Blessing 4 5 6', json: '{ "weapon": "2 3", "armor": "1", "blessing": "4 5 6" }', types: ['character-front'] },
  { column: 'cohort', key: 'cohort', what: 'Cohort name, second edition. Empty for none.', example: 'Familiar', types: ['character-front'] },
  { column: 'hand_size', key: 'handSize', what: 'Hand size, then the sizes behind feat boxes.', example: '5 6', types: ['character-skills', 'character-role', 'character-role-alt'] },
  { column: 'proficiencies', key: 'proficiencies', what: 'Comma separated. <code>[ ]</code> before one = a feat box, not checked yet.', example: 'Light Armor, [ ] Heavy Armor, Weapons', types: ['character-skills', 'character-role', 'character-role-alt'] },
  { column: 'skills', key: 'skills', what: 'One attribute per line with its die and feat labels, its skills on the lines below with a colon.', example: 'Strength d8 +1 +2 +3\\nMelee: Strength +2\\nDexterity d6 +1 +2', types: ['character-skills'] },
  { column: 'role_name', key: 'roleName', what: 'Name of the role.', example: 'Dedicant of the Still Mind', types: ['character-role', 'character-role-alt'] },
  { column: 'character', key: 'character', what: 'Links the cards of one character (front, skills, roles, tokens) or one alt role. Any text, the same on every card of the group.', example: 'seelah', types: CHARACTERS },
  { column: 'wildcard', key: 'wildcard', what: 'Up to 6 boxes, each a <code># Title</code> line followed by its text.', example: '# Undead\\nAdd 1d4 to your checks.\\n# Fire\\nBanish a card.', json: '[{ "title": "Undead", "text": "Add 1d4 to your checks." }, { "title": "Fire", "text": "Banish a card." }]', types: ['wildcard'] },
  { column: 'roster', key: 'roster', what: 'A 6 by 6 table. First line: column names, then one line per row, cells split by <code>|</code>.', example: 'Wrath | Pride\\nThug (0) | Cultist (1)', json: '{ "columns": ["Wrath", "Pride"], "cells": [["Thug (0)", "Cultist (1)"]] }', types: ['bane-roster'] },
  { column: 'image', key: 'image', what: 'Art: a file name from the set\'s image library, or a link.', example: 'longsword.png' },
  { column: 'image_fit', key: 'imageFit', what: '<code>cover</code> (fill the window, crop) or <code>contain</code> (show it all). Empty: cover.', example: 'contain' },
  { column: 'art_on_paper', key: 'artOnPaper', what: '<code>yes</code> for art with a transparent background, drawn on the frame\'s paper. Empty: the type\'s default (yes for weapons, armor and items).', example: 'no', json: 'false' },
  { column: 'image_scale', key: 'imageScale', what: 'Art size in %. Empty: 100.', example: '120', json: '120' },
  { column: 'image_x', key: 'imageX', what: 'Moves the art right (negative: left), in mm.', example: '2', json: '2' },
  { column: 'image_y', key: 'imageY', what: 'Moves the art down (negative: up), in mm.', example: '-3', json: '-3' },
  { column: 'image_rotation', key: 'imageRotation', what: 'Turns the art, in degrees.', example: '90', json: '90' },
  { column: 'set', key: 'set', what: 'Set name on this card. Empty: the set\'s own.', example: 'Ember Crown' },
  { column: 'set_icon', key: 'setIcon', what: 'Set icon on this card: an image library file name or a link. Empty: the set\'s own.', example: 'crown.png' },
  { column: 'license_line', key: 'licenseLine', what: 'License line on this card. Empty: the set\'s own.', example: 'Fan made, not official.' },
  { column: 'count', key: 'count', what: 'Copies of this card in the set. Empty: 1.', example: '3', json: '3' },
  { column: 'back', key: 'back', what: 'Name of the card printed on the back. Add the type if two cards share the name.', example: 'Watchtower|location' },
]
