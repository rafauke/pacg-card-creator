import type { Card } from './types'
import { blankCard } from './cards'
import { parseDeckList } from './location'
import { parseCharacterDeck } from './character'
import { parseWildcard } from './wildcard'
import { parseRoster } from './roster'
import { SAMPLE_CARDS } from './samples'
import { linkCharactersByName } from './characterLink'
import { resolveBackRefs } from './cardBack'

export const EMBER_CROWN_SET_NAME = 'Demo: The Ember Crown cards'
export const EMBER_CROWN_SET_MARK = 'Ember Crown'
export const STORY_TRAIT = { name: 'Story', color: '' }

const LOCATION_DECK = 'Monster 1/2/3; Barrier 1/1/2; Weapon 1/1/1; Spell 0/1/1; Armor 0/1/1; Item 1/1/1; Ally 1/1/1; Blessing 1/1/2'

const STORY_MARKUP = /\[\[|\{\{/

function texts(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (value && typeof value === 'object') return Object.values(value).flatMap(texts)
  return []
}

export function usesStory(card: Card): boolean {
  return texts(card).some((t) => STORY_MARKUP.test(t))
}

const STORY_MARKED_TYPES = new Set(['monster', 'barrier', 'weapon', 'spell', 'armor', 'item', 'ally', 'blessing', 'location'])

export function needsStoryTrait(card: Card): boolean {
  return usesStory(card) && STORY_MARKED_TYPES.has(card.type)
}

function sample(name: string): Partial<Card> {
  const { id, number, ...card } = SAMPLE_CARDS.find((c) => c.name === name)!
  return card
}

export const EMBER_CROWN_CARDS: Card[] = [
  {
    name: 'Ember Beetle',
    type: 'monster',
    level: '1',
    traits: ['Vermin', 'Fire'],
    check: 'Combat 8',
    powers: 'Resistant to Fire. Vulnerable to Piercing.\n\nIf defeated by less than 4, shuffle this monster into its location.\n\nIf undefeated, suffer the scourge Wounded.',
  },
  {
    name: 'Bandit',
    type: 'monster',
    level: '1',
    traits: ['Human', 'Rogue'],
    check: 'Combat 9\nor Diplomacy 7',
    powers: 'Before acting, succeed at a Dexterity or Perception 6 check or discard a random card.\n\nIf undefeated, shuffle this monster into a random other location.',
  },
  {
    name: 'Smoke Hound',
    type: 'monster',
    level: '1',
    traits: ['Animal', 'Fire'],
    check: 'Combat 9\nor Survival 6',
    powers: 'Immune to Fire. Vulnerable to Cold.\n\nBefore acting, succeed at a Constitution or Fortitude 6 check or suffer 1 Fire damage and the scourge Dazed.',
  },
  {
    name: 'Thorn Thicket',
    type: 'barrier',
    level: '1',
    traits: ['Obstacle', 'Plant'],
    check: 'Strength or Melee or Survival 7',
    powers: 'If undefeated, suffer the scourge Entangled, then end your turn.',
  },
  {
    name: 'Smoldering Rubble',
    type: 'barrier',
    level: '1',
    traits: ['Obstacle', 'Fire'],
    specialTraits: [{ name: 'Trigger', color: '' }],
    check: 'Strength or Dexterity 7',
    powers: 'When examined, encounter this barrier.\n\nIf undefeated, suffer 1d4 Fire damage.\n\nIf defeated at the Mill, read journal entry [[rubble-cleared]].',
  },
  {
    name: 'Collapsed Bridge',
    type: 'barrier',
    level: '2',
    traits: ['Obstacle', 'Veteran'],
    check: 'Dexterity or Acrobatics 9\nThen Strength 9',
    powers: 'Cannot be evaded.\n\nIf you have {{Corvin\'s Debt}}, read journal entry [[safe-crossing]] instead of attempting the check.\n\nIf undefeated, reload this barrier into its location and **end your exploration**.',
  },
  {
    name: 'Ember-Forged Blade',
    type: 'weapon',
    level: '2',
    traits: ['Sword', 'Melee', 'Slashing', 'Fire', 'Magic'],
    check: 'Strength or Melee 9',
    powers: 'For your combat check, reveal to use Strength or Melee + 1d8+1 and add the Fire trait; if proficient, you may additionally discard to add another 1d6.\n\nAfter playing this weapon, you may not play an Offhand boon this encounter.',
  },
  {
    name: 'Cinder Bolt',
    type: 'spell',
    level: '1',
    traits: ['Magic', 'Arcane', 'Attack', 'Fire'],
    check: 'Intelligence or Arcane 6',
    powers: 'For your combat check, banish to use Arcane + 2d4 and add the Fire trait.\n\nIf you banish this card at the Cinder Gate, read journal entry [[bolt-echo]].\n# During recovery\nIf proficient, discard this card; you may succeed at an Arcane 7 check to recharge it instead.',
  },
  {
    name: 'Soot-Stained Leather',
    type: 'armor',
    level: '1',
    traits: ['Light Armor'],
    check: 'Constitution or Fortitude 6',
    powers: 'When you suffer Combat or Fire damage, freely reveal to reduce it by 1.\n\nIf proficient, when you suffer Fire damage, you may recharge to reduce it to 0.',
  },
  sample('Chain Shirt'),
  {
    name: 'Burn Salve',
    type: 'item',
    level: '1',
    traits: ['Alchemical', 'Healing'],
    check: 'Craft or Wisdom 5',
    powers: 'When a local character would suffer Fire damage, recharge to reduce it by 1.\n\nDiscard to heal 1d4 cards.',
  },
  sample('Healing Potion'),
  {
    name: 'Lamp Oil',
    type: 'item',
    level: '1',
    traits: ['Alchemical', 'Liquid'],
    check: 'Craft or Knowledge 6',
    powers: 'On your combat check, discard to add 1d6 and the Fire trait.\n\nOn your check to defeat a Lock or Obstacle barrier, bury to add 2d4.\n\nAt the Watchtower, you may bury this card to read journal entry [[oil-fire]].',
  },
  {
    name: 'Wandering Priest',
    type: 'ally',
    level: '1',
    traits: ['Human', 'Cleric'],
    check: 'Wisdom or Divine 6',
    powers: 'On a local Wisdom or Divine check, recharge to add 1d6.\n\nDiscard to explore. This exploration, if you would suffer damage, reduce it by 1.',
  },
  sample('Sage'),
  {
    name: 'Hollowmere Watchman',
    type: 'ally',
    level: '1',
    traits: ['Human', 'Soldier'],
    check: 'Charisma or Diplomacy 6',
    powers: 'On a local combat check, recharge to add 1d4.\n\nDiscard to explore. This exploration, on your combat checks, add 1d4.\n\nWhen you acquire this card, read journal entry [[watch-joins]].',
  },
  {
    name: 'Blessing of the Hearth',
    type: 'blessing',
    level: '1',
    traits: ['Divine'],
    check: 'Wisdom or Divine 4 + #',
    powers: 'On any check, discard to bless.\n\nDiscard to explore. This exploration, reduce Fire damage you suffer by 1.',
    hour: 'On your check with the Fire trait, add 1d4.',
  },
  sample('Blessing of the Dawn'),
  {
    name: 'Watchtower',
    type: 'location',
    level: '1',
    traits: ['Wilderness', 'Ruin'],
    atLocation: 'When you explore, you may first examine the top card of this location.',
    toClose: 'Succeed at a Perception or Survival 5 + # check.',
    whenClosed: 'Read journal entry [[tower-door]]. Then flip this card and build its other side as a small location.',
    deck: parseDeckList(LOCATION_DECK),
    back: 'Watchtower Cellar',
  },
  {
    name: 'Watchtower Cellar',
    type: 'location',
    level: '1',
    traits: ['Underground', 'Ruin'],
    atLocation: 'When you fail a check to defeat a bane, suffer 1 Fire damage.',
    toClose: 'Succeed at a Disable or Perception 5 + # check.',
    whenClosed: 'Read journal entry [[cellar]].',
    deck: parseDeckList('Monster 1/2/3; Barrier 2/2/3; Weapon 0/1/1; Spell 0/0/1; Armor 0/1/1; Item 2/2/2; Ally 0/0/0; Blessing 1/1/1'),
  },
  {
    name: 'Market',
    type: 'location',
    level: '2',
    traits: ['Urban'],
    atLocation: 'On your check to acquire an item or ally, add 1d4.',
    toClose: 'Succeed at a Charisma or Diplomacy 6 + # check.',
    whenClosed: 'Read journal entry [[market-stall]].',
    deck: parseDeckList(LOCATION_DECK),
  },
  {
    name: 'Cinder Gate',
    type: 'location',
    level: '3',
    traits: ['Dungeon', 'Fire'],
    atLocation: 'At the end of your turn, suffer 1 Fire damage.',
    toClose: 'If you have {{Gatewarden\'s Seal}}, read journal entry [[seal-opens]]. Otherwise, succeed at an Arcane or Divine 7 + # check.',
    whenClosed: 'Each character may recharge a card.',
    deck: parseDeckList(LOCATION_DECK),
  },
  {
    name: 'Masked Arsonist',
    type: 'story-bane',
    subtype: 'Monster',
    level: '1',
    traits: ['Human', 'Fire'],
    check: 'Combat 8 + #',
    powers: 'Immune to Fire.\n\nBefore acting, the hourglass loses 1 blessing.\n\nIf undefeated, each local character suffers 1 Fire damage.',
    flavor: 'They asked for the ledger. They brought torches either way.',
  },
  {
    name: 'Corvin Ashe',
    type: 'story-bane',
    subtype: 'Monster',
    level: '1',
    traits: ['Human', 'Rogue', 'Veteran'],
    check: 'Combat 9 + ##\nor Diplomacy 8 + #',
    powers: 'On your check to defeat Corvin Ashe, if you have {{Ashmarked}}, add 1d4; he knows the smell of his own lamp oil.\n\nIf undefeated, shuffle him into a random other location.',
    flavor: 'Corvin never burned a ledger he could sell.',
  },
  {
    name: 'Masked Buyer',
    type: 'story-bane',
    subtype: 'Monster',
    level: '2',
    traits: ['Human', 'Noble'],
    check: 'Diplomacy or Perception 9\nThen Combat 8 + #',
    powers: 'If you have {{Ledger Found}}, the difficulty of each check to defeat the Masked Buyer is reduced by 2.\n\nIf undefeated, banish a random ally from your hand.',
  },
  {
    name: 'Ash Drake',
    type: 'story-bane',
    subtype: 'Monster',
    level: '3',
    traits: ['Dragon', 'Fire', 'Veteran'],
    check: 'Combat 10 + #',
    powers: 'Immune to Fire. Vulnerable to Cold.\n\nBefore acting, each local character must succeed at a Constitution or Fortitude 8 check or suffer 1d4 Fire damage.\n\nIf undefeated, the hourglass loses 2 blessings.',
  },
  {
    name: 'Cinder Queen',
    type: 'story-bane',
    subtype: 'Monster',
    level: '3',
    traits: ['Human', 'Sorcerer', 'Fire', 'Veteran'],
    check: 'Arcane or Divine 10 + #\nThen Combat 11 + #',
    powers: 'If you have {{Ashmarked}}, the difficulty of each check to defeat the Cinder Queen is increased by 2.\n\nIf undefeated, each character suffers 1 Fire damage and the hourglass loses 1 blessing.',
    flavor: '"You\'ve read my books. Now you know what Hollowmere owes me."',
  },
  {
    name: 'Ash Cultist',
    type: 'story-bane',
    subtype: 'Monster',
    level: '1',
    traits: ['Human', 'Cultist'],
    check: 'Combat 7 + #\nor Diplomacy 6 + #',
    powers: 'Before acting, succeed at a Wisdom or Divine 6 check or suffer the scourge Frightened.\n\nIf undefeated, the next check to defeat a story bane at this location is increased by 2.',
  },
  {
    name: 'Debt Collector',
    type: 'story-bane',
    subtype: 'Monster',
    level: '2',
    traits: ['Human', 'Thug'],
    check: 'Combat 10\nor Diplomacy 9',
    powers: 'If undefeated, banish a random boon from your hand; if you cannot, suffer the scourge Wounded.',
  },
  {
    name: 'Burning Wheel',
    type: 'story-bane',
    subtype: 'Barrier',
    level: '1',
    traits: ['Fire', 'Obstacle'],
    specialTraits: [{ name: 'Trigger', color: '' }],
    check: 'Strength or Fortitude 7 + #',
    powers: 'When examined, encounter this barrier.\n\nIf defeated, read journal entry [[wheel-stopped]].\n\nIf undefeated, each local character suffers 1 Fire damage and the hourglass loses 1 blessing.',
  },
  {
    name: 'Mill Thug',
    type: 'story-bane',
    subtype: 'Monster',
    level: '1',
    traits: ['Human', 'Thug'],
    check: 'Combat 7 + #\nor Diplomacy 5 + #',
    powers: 'If undefeated, discard a random card.',
  },
  {
    name: 'Falling Embers',
    type: 'story-bane',
    subtype: 'Barrier',
    level: '2',
    traits: ['Fire', 'Obstacle'],
    check: 'Dexterity or Acrobatics 5 + #',
    powers: 'If undefeated, each local character suffers 1 Fire damage.',
  },
  ...['A1', 'A2', 'A3', 'A4'].map((level) => ({
    name: 'Ember Henchman',
    type: 'henchman-proxy',
    level,
    traits: ['Fire'],
  })),
  {
    name: 'Ember Villain',
    type: 'villain-proxy',
    level: 'V1',
  },
  {
    name: 'Edda Thorn',
    type: 'character-front',
    level: '0',
    flavor: 'Edda kept the watchtower above Hollowmere for ten quiet years. When the smoke rose over the mill, she was the first one down the hill, and her hound Pitch was right behind her.',
    favoredCard: 'Weapon',
    cohort: 'Pitch',
    characterDeck: parseCharacterDeck('Weapon 3 4 5; Spell 0; Armor 1 2; Item 3 4 5; Ally 3 4 5; Blessing 5 6 7 8'),
  },
  {
    name: 'Edda Thorn',
    type: 'character-skills',
    level: '0',
    traits: ['Human', 'Ranger'],
    handSize: '5 6',
    proficiencies: 'Light Armor, Weapon',
    skills: 'Strength d6 +1 +2\nDexterity d10 +1 +2 +3 +4\nRanged: Dexterity +2\nConstitution d6 +1 +2\nIntelligence d6 +1 +2\nWisdom d8 +1 +2 +3\nPerception: Wisdom +2\nSurvival: Wisdom +2\nCharisma d6 +1 +2',
    powers: 'On your Ranged combat check, you may discard a card to add 1d6 ([ ] 1d8).\n\nWhen you explore at a Wilderness location, you may first examine the top card of your location ([ ] and put it on the bottom).\n\n[ ] When a local character suffers Fire damage, you may recharge a card to reduce it by 1.',
  },
  {
    name: 'Edda Thorn',
    type: 'character-role',
    level: '0',
    roleName: 'Warden of the Ash',
    flavor: 'Smoke tells you where to go. Ash tells you who was there.',
    handSize: '5 6 7',
    proficiencies: 'Light Armor, Weapon',
    powers: 'On your Ranged combat check, you may discard a card to add 1d6 ([ ] 1d8) ([ ] 1d10).\n\nWhen you explore at a Wilderness location, you may first examine the top card of your location ([ ] and put it on the bottom).\n\n[ ] When a local character suffers Fire damage, you may recharge a card to reduce it by 1 ([ ] to 0).\n\n[ ] On your check ([ ] or a local check) against a Fire bane, add 1d4.\n\n[ ] After you defeat a Fire monster ([ ] or any monster), you may recharge a card to explore.\n\n[ ] At the end of your turn, you may examine the top card of your location.',
  },
  {
    name: 'Edda Thorn',
    type: 'character-role',
    level: '0',
    roleName: 'Huntmaster of Hollowmere',
    flavor: 'Pitch finds the trail. Edda finishes it.',
    handSize: '5 6 7',
    proficiencies: 'Light Armor, Weapon, [ ] Heavy Armor',
    powers: 'On your Ranged ([ ] or Melee) combat check, you may discard a card to add 1d6 ([ ] 1d8).\n\nWhen you explore at a Wilderness ([ ] or Urban) location, you may first examine the top card of your location ([ ] and put it on the bottom).\n\n[ ] When a local character suffers Fire damage, you may recharge a card to reduce it by 1.\n\n[ ] When you play Pitch, you may recharge it instead of discarding it.\n\n[ ] On your check against a monster, if Pitch is in your hand, add 1d4 ([ ] 1d6).\n\n[ ] At the start of your turn, you may examine the top card of your location; if it is a monster, you may encounter it.',
  },
  {
    name: 'Ember Pact',
    type: 'character-role-alt-front',
    level: '0',
    powers: 'This role card adds to your existing character card’s proficiencies, hand size, and powers rather than replacing them. When you gain a power feat, you may choose it from either your character or role card.',
  },
  {
    name: 'Ember Pact',
    type: 'character-role-alt',
    level: '0',
    roleName: 'Keeper of the Coals',
    flavor: 'Some fires you put out. Some you carry.',
    handSize: '[ ] +1',
    proficiencies: 'Arcane',
    powers: 'On your check with the Fire trait, add 1d4.\n\n[ ] When you would suffer Fire damage, you may recharge a card to reduce it by 1 ([ ] 2).\n\n[ ] Gain the skill Arcane: Wisdom +2.',
  },
  {
    name: 'Pitch',
    type: 'cohort',
    level: '0',
    traits: ['Animal', 'Dog'],
    powers: 'On your Perception or Survival check, recharge to add 1d6.\n\nOn a local combat check, discard to add 1d6; if the bane has the Fire trait, recharge instead of discarding.\n\nAt the Watchtower, discard to read journal entry [[pitch-scent]].',
    flavor: 'Pitch can smell lamp oil through a closed door.',
  },
  {
    name: 'Miller Ostrand',
    type: 'supporter',
    level: '1',
    traits: ['Human', 'Commoner'],
    powers: 'Bury to let each local character draw a card.\n\nIf you have {{Miller\'s Friend}}, when a character would suffer damage, bury to reduce it to 0.',
    flavor: '"For the road," he says.',
  },
  {
    name: 'Ledger Clerk',
    type: 'supporter',
    level: '2',
    traits: ['Human', 'Scholar'],
    powers: 'On your Knowledge or Perception check, bury to add 1d6.\n\nIf you have {{Ledger Found}}, bury to examine the top 2 cards of your location; put them back in any order.',
  },
  {
    name: 'Choking Smoke',
    type: 'scourge',
    level: '0',
    powers: 'On your check, the difficulty is increased by 1.\n\nAt the end of your turn, you may succeed at a Constitution or Fortitude 8 check to remove this scourge.',
  },
  sample('Haunted'),
  {
    name: 'Signs of the Ash',
    back: 'Ember Crown Roster',
    type: 'wildcard',
    level: '1',
    wildcard: parseWildcard(
      '# Ash of the Mill\nWhen you encounter a bane with the Fire trait, suffer 1 Fire damage.\n' +
        '# Ash of the Road\nAfter you move, you may discard a card to move again.\n' +
        '# Ash of the Ledger\nOn your check to acquire an ally, the difficulty is increased by 1. If you have {{Ledger Found}}, read journal entry [[ledger-signs]].\n' +
        '# Ash of the Tower\nWhen you explore, you may first examine the top card of your location.\n' +
        '# Ash of the Hills\nAt the end of your turn, if you are at a Wilderness location, recharge a card.\n' +
        '# Ash of the Gate\nWhen you play a spell on your combat check, add the Fire trait.',
    ),
  },
  {
    name: 'Ember Crown Roster',
    type: 'bane-roster',
    level: '',
    roster: parseRoster(
      [
        'Arsonist | Beast | Cult | Hazard | Noble | Thug',
        'Masked Arsonist (1) | Cinder Rat Swarm (1) | Ash Cultist (1) | Burning Wheel (1) | Corvin Ashe (1) | Mill Thug (1)',
        'Torchbearer (2) | Coal Wolf (2) | Ember Acolyte (2) | Falling Embers (2) | Masked Buyer (2) | Debt Collector (2)',
        'Lamplighter (1) | Ember Crow (1) | Smoke Whisperer (1) | Ash Storm (1) | Tax Assessor (1) | Thug (1)',
        'Oil Merchant (2) | Grey Boar (2) | Cinder Priest (2) | Falling Roof (2) | Ledger Lord (2) | Mill Foreman (2)',
        'Fire Dancer (3) | Hearth Beast (3) | Crown Herald (3) | Gate of Flame (3) | Ash Baron (3) | Dock Brawler (3)',
        'Cinder Queen (3) | Ash Drake (3) | Ember Prophet (3) | Ash Slide (3) | Lady Cinders (3) | Gatewarden (3)',
      ].join('\n'),
    ),
    powers: 'When # is 3 or less, use this roster. Levels are listed in parentheses. If you randomly choose a story bane of a level higher than #, randomly choose a different one. If you choose Corvin Ashe, read journal entry [[corvin-again]].',
  },
].map((c, i) => {
  const card = { ...blankCard(c as Partial<Card>), number: String(i + 1) }
  return needsStoryTrait(card) ? { ...card, specialTraits: [...card.specialTraits, { ...STORY_TRAIT }] } : card
})

export function emberCrownCards(newId: () => string): Card[] {
  const cards = EMBER_CROWN_CARDS.map((c) => ({ ...structuredClone(c), id: newId() }))
  resolveBackRefs(cards)
  return linkCharactersByName(cards, newId)
}
