import type { Card } from './types'
import { blankCard } from './cards'
import { resolveBackRefs } from './cardBack'
import { parseCharacterDeck } from './character'
import { linkCharactersByName } from './characterLink'
import { parseDeckList } from './location'

export const FIRST_EDITION_DEMO_NAME = 'Demo: First edition cards'
export const FIRST_EDITION_DEMO_MARK = 'The Drowned Bell'

const NESSA = { name: 'Nessa Quill', level: 'C' }
const NESSA_TRAITS = ['Female', 'Dwarf', 'Bard']

export const FIRST_EDITION_DEMO_CARDS: Card[] = [
  {
    name: 'Reed Cutter',
    type: 'weapon',
    level: 'B',
    traits: ['Knife', 'Melee', 'Slashing', 'Basic'],
    check: 'Strength or Melee 6',
    powers: 'For your combat check, reveal this card to roll your Strength or Melee die + 1d6. If the bane has the Aquatic trait, add another 1d4.\n\nDiscard this card to add 1d8 to your check to defeat a barrier that has the Obstacle trait.',
  },
  {
    name: 'Lantern Tide',
    type: 'spell',
    level: 'B',
    traits: ['Magic', 'Arcane', 'Divine', 'Elite'],
    check: 'Intelligence or Arcane or Wisdom or Divine 6',
    powers: 'Discard this card to examine the top 2 cards of your location deck, then put them back in any order.\n\nIf you do not have either the Arcane or Divine skill, banish this card.\n# Recharge\nSucceed at an Arcane or Divine 8 check to recharge this card instead of discarding it.',
  },
  {
    name: 'Ferryman\'s Coat',
    type: 'armor',
    level: 'B',
    traits: ['Light Armor', 'Basic'],
    check: 'Constitution or Fortitude 4',
    powers: 'Recharge this card to reduce Combat damage dealt to you by 1.\n\nBury this card to reduce damage of any type dealt to you by 3. If you are proficient with light armors, discard it instead of burying it.',
  },
  {
    name: 'Jar of Glowmoss',
    type: 'item',
    level: 'B',
    traits: ['Tool', 'Light', 'Basic'],
    check: 'Wisdom or Survival 5',
    powers: 'Reveal this card to add 1d4 to your Perception check.\n\nBanish this card to evade a bane that has the Undead trait.',
  },
  {
    name: 'Osk the Ferryman',
    type: 'ally',
    level: 'B',
    traits: ['Human', 'Sailor', 'Elite'],
    check: 'Charisma or Diplomacy 7',
    powers: 'When you move, recharge this card to bring another character at your location with you.\n\nDiscard this card to explore your location. Add 1d6 to your first check during this exploration.',
    flavor: '"Two coins to cross. Three if it rings."',
  },
  {
    name: 'Blessing of Still Water',
    type: 'blessing',
    level: 'B',
    traits: ['Divine', 'Basic'],
    check: 'Wisdom 5\nor Divine 4',
    powers: 'Discard this card to add 1 die to a check.\n\nDiscard this card to add 2 dice to a Wisdom or Fortitude check.\n\nDiscard this card to explore your location.\n# Recharge\nIf nobody at your location has any cards in their discard pile, recharge this card instead of discarding it.',
  },
  {
    name: 'The Bell\'s Tongue',
    type: 'loot',
    subtype: 'Weapon',
    level: '1',
    traits: ['Mace', 'Melee', 'Bludgeoning', 'Magic'],
    powers: 'For your combat check, reveal this card to roll your Strength or Melee die + 1d10; you may additionally discard this card to add another 1d10.\n\nAfter you defeat a henchman or villain with this card, each character at your location may recharge a card from their discard pile.',
    flavor: 'It took six people to lift it out of the pond. It hums when you carry it.',
  },
  {
    name: 'Silt Crawler',
    type: 'monster',
    level: 'B',
    traits: ['Vermin', 'Aquatic', 'Basic'],
    check: 'Combat 9',
    powers: 'Before the encounter, succeed at a Dexterity or Acrobatics 6 check or discard a card.\n\nIf undefeated, put this card on top of the location deck instead of shuffling it in.',
  },
  {
    name: 'Rotten Jetty',
    type: 'barrier',
    level: 'B',
    traits: ['Obstacle', 'Veteran'],
    check: 'Dexterity or Acrobatics 7\nor Wisdom or Perception 9',
    powers: 'The difficulty to defeat this barrier is increased by the number of other characters at your location.\n\nIf undefeated, you are dealt 1d4 Combat damage, your turn ends, and this card is banished.',
  },
  {
    name: 'Drowned Ringer',
    type: 'henchman-1e',
    subtype: 'Monster',
    level: 'B',
    traits: ['Undead', 'Aquatic'],
    check: 'Combat 11\nor Divine 9',
    powers: 'The Drowned Ringer is immune to the Mental and Poison traits.\n\nIf undefeated, each character at your location recharges a random card.\n\nIf defeated, you may immediately attempt to close this location.',
  },
  {
    name: 'Mother Undertow',
    type: 'villain-1e',
    subtype: 'Monster',
    level: 'B',
    traits: ['Hag', 'Aquatic', 'Sorcerer'],
    check: 'Combat 13\nthen Wisdom or Divine 8',
    powers: 'Before the encounter, each character at your location succeeds at a Wisdom 7 check or discards an ally.\n\nDamage dealt by Mother Undertow is Cold damage.',
    flavor: 'She never wanted the bell. She wanted the quiet it left.',
  },
  {
    name: 'Bell Pond',
    back: 'Bell Pond|location-back',
    type: 'location',
    level: 'B',
    atLocation: 'After you acquire a boon, recharge a random card from your hand.',
    toClose: 'Succeed at a Constitution or Fortitude 7 check.',
    whenClosed: 'When you end your turn here, you may recharge a card from your discard pile that has the Aquatic trait.',
    deck: parseDeckList('Monster 3; Barrier 2; Weapon 0; Spell 1; Armor 0; Item 1; Ally 1; Blessing 1'),
  },
  {
    name: 'Bell Pond',
    type: 'location-back',
    level: 'B',
    flavor: 'The water has gone down far enough to show the old chapel roof. Children dare each other to touch the weathervane. Nobody has to dare them to leave before dark.',
    whenClosed: 'When you end your turn here, you may recharge a card from your discard pile that has the Aquatic trait.',
  },
  {
    name: 'Low Water',
    back: 'Low Water|scenario-back',
    type: 'scenario',
    level: 'B',
    powers: 'When a character fails a check at Bell Pond, the bell rings: discard the top card of the blessings deck.',
    villain: 'Mother Undertow',
    list: 'Drowned Ringer',
    reward: 'Each character chooses a spell or an item from the box that has the Basic or Elite trait.',
  },
  {
    name: 'Low Water',
    type: 'scenario-back',
    level: 'B',
    flavor: 'The chapel at Hollowmere went under sixty years ago, bell and all. Last night the whole village heard it ring. This morning the pond is a foot lower, and wet footprints lead up to the mill.',
    list: 'Bell Pond\nReed Beds\nOld Boathouse\nMill Race\nSunken Chapel\nToll Cottage\nEel Market\nFlooded Crypt',
  },
  {
    name: 'The Drowned Bell',
    back: 'The Drowned Bell|adventure-back',
    type: 'adventure',
    level: 'B',
    list: 'Low Water\nWet Footprints\nWhat the Ferryman Saw\nThe Chapel Below',
    reward: 'Each character gains a card feat. Add The Bell\'s Tongue to one character\'s deck.',
  },
  {
    name: 'The Drowned Bell',
    type: 'adventure-back',
    level: 'B',
    flavor: 'Somebody is ringing a bell at the bottom of the pond. Every time it sounds, another name goes missing from the parish book. Find the rope, and find out who is pulling it.',
  },
  {
    name: 'Songs from the Deep',
    back: 'Songs from the Deep|adventure-path-back',
    type: 'adventure-path',
    level: '',
    list: 'The Drowned Bell\nSalt in the Well\nThe Lighthouse Choir\nA Tide with Teeth',
    reward: 'Each character chooses a type of boon, and from now on may start a scenario with 1 extra card of that type.',
  },
  {
    name: 'Songs from the Deep',
    type: 'adventure-path-back',
    level: '',
    flavor: 'Hollowmere was the first place to hear the water sing. It will not be the last. Follow the river down to the coast, from one drowned voice to the next, and reach the sea before the song has enough singers to finish.',
  },
  {
    ...NESSA,
    type: 'character-front',
    traits: NESSA_TRAITS,
    favoredCard: 'Your choice',
    characterDeck: parseCharacterDeck('Weapon 2 3 4; Spell 3 4 5; Armor 1 2; Item 3 4 5; Ally 3 4; Blessing 3 4 5'),
  },
  {
    ...NESSA,
    type: 'character-skills',
    traits: NESSA_TRAITS,
    handSize: '5 6',
    proficiencies: 'Light Armors, [ ] Weapons',
    skills: 'Strength d8 +1 +2 +3\nDexterity d4 +1\nConstitution d10 +1 +2 +3\nFortitude: Constitution +1\nIntelligence d6 +1 +2\nCraft: Intelligence +3\nWisdom d6 +1 +2\nCharisma d10 +1 +2 +3 +4\nArcane: Charisma +1\nDiplomacy: Charisma +1',
    powers: 'When another character at your location attempts a check, you may recharge a card to add 1d4 ([ ]+1).\n\nAfter you close a location, shuffle 1 ([ ] 2) random cards from your discard pile into your deck.',
  },
  {
    ...NESSA,
    type: 'character-role',
    roleName: 'Bellfounder',
    flavor: 'A good bell takes a month to cast and one bad night to crack. Nessa has had a lot of bad nights.',
    handSize: '5 6 7',
    proficiencies: 'Light Armors, [ ] Heavy Armors, [ ] Weapons',
    powers: 'When another character at your location attempts a check, you may recharge a card to add 1d4 ([ ]+1) ([ ]+2).\n\nAfter you close a location, shuffle 1 ([ ] 2) random cards from your discard pile into your deck.\n\n[ ] Add 2 ([ ] 4) to your check to defeat a barrier.\n\n[ ] When you play a weapon that has the Bludgeoning trait, you may recharge it ([ ] or shuffle it into your deck) instead of discarding it.\n\n[ ] When you are dealt Combat damage, you may reveal a weapon to reduce it by 1.',
  },
  {
    ...NESSA,
    type: 'character-role',
    roleName: 'Tide Singer',
    flavor: 'She learned the song so she could get the last verse wrong.',
    handSize: '5 6 7',
    proficiencies: 'Light Armors, [ ] Weapons',
    powers: 'When another character at your location attempts a check, you may recharge a card to add 1d4 ([ ]+1) ([ ]+2).\n\nAfter you close a location, shuffle 1 ([ ] 2) random cards from your discard pile into your deck.\n\n[ ] Add 2 ([ ] 4) to your check to recharge a spell.\n\n[ ] At the start of your turn, you may examine the top ([ ] or bottom) card of your location deck.\n\n[ ] When a bane at your location has the Aquatic ([ ] or Undead) trait, you may discard a spell to evade it.',
  },
  { ...NESSA, type: 'token', traits: NESSA_TRAITS },
  {
    ...NESSA,
    type: 'token-back',
    flavor: 'Nessa\'s grandmother cast the Hollowmere bell and cried when the pond took it. Nessa grew up with the molds in the workshop and the tune in her head. She came to the village to take some measurements. Then the bell rang, half a tone flat, and she took it personally.',
  },
].map((c) => blankCard(c as Partial<Card>))

export function firstEditionDemoCards(newId: () => string): Card[] {
  const cards = FIRST_EDITION_DEMO_CARDS.map((c) => ({ ...structuredClone(c), id: newId() }))
  resolveBackRefs(cards)
  return linkCharactersByName(cards, newId)
}
