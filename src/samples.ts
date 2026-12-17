import type { Card } from './types'
import { blankCard } from './cards'
import { parseDeckList } from './location'
import { parseCharacterDeck } from './character'
import { parseWildcard } from './wildcard'
import { parseRoster } from './roster'

export const SAMPLE_CARDS: Card[] = [
  blankCard({
    name: 'Longsword',
    type: 'weapon',
    level: '1',
    traits: ['Sword', 'Melee', 'Slashing'],
    check: 'Strength or Melee 8',
    powers: 'For your combat check, reveal to use Strength or Melee + 1d8; if proficient, you may additionally discard to add another 1d6.\n\nOn a local check to defeat a Lock or Obstacle barrier, recharge to add 1d4.',
    number: '1',
  }),
  blankCard({
    name: 'Shocking Grasp',
    type: 'spell',
    level: '1',
    traits: ['Magic', 'Arcane', 'Attack', 'Electricity'],
    check: 'Intelligence or Wisdom or Arcane or Divine 5',
    powers:
      'For your combat check, banish to use **Arcane** + 2d4 or **Divine** + 2d4.\n\nOn a local combat check, banish to add 1d12 and the Attack, Magic and Electricity traits.\n# During recovery\nIf proficient, discard this card; you may succeed at an Arcane or Divine 7 check to recharge it instead.',
    number: '2',
  }),
  blankCard({
    name: 'Chain Shirt',
    type: 'armor',
    level: '1',
    traits: ['Light Armor'],
    check: 'Constitution or Fortitude 7',
    powers: 'When you suffer Combat damage, freely reveal to reduce it by 1.\n\nIf proficient, when you suffer Combat damage, you may recharge to reduce it by 3 instead.',
    number: '3',
  }),
  blankCard({
    name: 'Healing Potion',
    type: 'item',
    level: '1',
    traits: ['Alchemical', 'Healing', 'Liquid'],
    check: 'Craft or Knowledge 6',
    powers: 'Discard to heal 1d4+1 cards.\n\nOn your Fortitude check, bury to add 1d6.',
    number: '4',
  }),
  blankCard({
    name: 'Sage',
    type: 'ally',
    level: '1',
    traits: ['Human', 'Scholar'],
    check: 'Intelligence or Knowledge 7',
    powers: 'On a local Intelligence or Knowledge check, recharge to add 1d6.\n\nRecharge to examine the top card of your location.\n\nDiscard to explore. This exploration, you may evade your encounters.',
    number: '5',
  }),
  blankCard({
    name: 'Blessing of the Dawn',
    type: 'blessing',
    level: '1',
    traits: ['Divine'],
    check: 'Wisdom or Divine 4 + #',
    hour: 'On your check against an Undead card, add 1d6.',
    powers: 'On any check, discard to bless.\n\nDiscard to explore. This exploration, on your checks against Undead cards, add 1d4.',
    number: '6',
  }),
  blankCard({
    name: 'Goblin Raider',
    type: 'monster',
    level: '1',
    traits: ['Goblin', 'Humanoid'],
    check: 'Combat 9\nor Stealth 7',
    powers: 'Vulnerable to Fire.\n\nBefore acting, succeed at a Dexterity or Perception 6 check or bury the top card of your deck.\n\nIf undefeated, shuffle this monster into a random other location.',
    number: '7',
  }),
  blankCard({
    name: 'Collapsing Bridge',
    type: 'barrier',
    level: '2',
    traits: ['Trap', 'Obstacle'],
    specialTraits: [{ name: 'Trigger', color: '' }],
    check: 'Dexterity or Acrobatics 10\nThen Strength 12',
    powers: 'When examined, encounter this barrier.\n\nIf undefeated, suffer 1d4 Combat damage and the scourge Wounded, then **end your exploration**.',
    number: '8',
  }),
  blankCard({
    name: 'Old Mill',
    type: 'location',
    level: '1',
    traits: ['Wilderness'],
    atLocation: 'When you encounter a monster, you may recharge a card to add 1d4.',
    toClose: 'Succeed at a Strength or Craft 5 + # check.',
    whenClosed: 'Each local character may heal a card.',
    deck: parseDeckList('Monster 2/3/4; Barrier 1/2/3; Weapon 1/1/1; Spell 0/0/1; Armor 0/1/1; Item 1/1/1; Ally 0/1/1; Blessing 1/1/2'),
    number: '9',
  }),
  blankCard({
    name: 'Marrow',
    type: 'story-bane',
    subtype: 'Monster',
    level: '1',
    traits: ['Human', 'Rogue', 'Veteran'],
    check: 'Combat 10 + ##\nor Diplomacy 8 + #',
    powers: 'Immune to Poison.\n\nBefore acting, succeed at a Perception 6 check or discard a random card.\n\nIf undefeated, shuffle this card into a random other location.',
    flavor: 'The gutters of the city answer to one name.',
    number: '10',
  }),
  blankCard({
    name: 'Rioting Crowd',
    type: 'story-bane',
    subtype: 'Barrier',
    level: '1',
    traits: ['Obstacle', 'Skirmish'],
    check: 'Charisma or Diplomacy 7 + #\nor Strength 9 + #',
    powers: 'Before acting, each local character must succeed at a Dexterity or Acrobatics 6 check or suffer 1 Combat damage.\n\nIf undefeated, shuffle this barrier into a random other location.',
    number: '11',
  }),
  blankCard({
    name: 'Gutter Thug',
    type: 'henchman-proxy',
    level: 'B1',
    traits: ['Human'],
    number: '12',
  }),
  blankCard({
    name: 'Lady Veyra',
    type: 'villain-proxy',
    level: 'V1',
    number: '13',
  }),
  blankCard({
    name: 'Kaelen',
    type: 'character-front',
    level: '0',
    flavor:
      'A member of a disciplined order of warrior monks devoted to a god of knowledge, Kaelen scours the world for his kidnapped sister Kaela, whose martial arts prowess matches his own. He is as comfortable with a tatami mat as a temple sword, or his fists that move with lightning speed.',
    favoredCard: 'Blessing',
    characterDeck: parseCharacterDeck('Weapon 2 3; Spell 0 1 2; Armor 0; Item 3 4 5; Ally 3 4 5; Blessing 7 8 9 10'),
    number: '14',
  }),
  blankCard({
    name: 'Kaelen',
    type: 'character-skills',
    level: '0',
    traits: ['Human', 'Monk'],
    handSize: '5 6',
    skills:
      'Strength d8 +1 +2 +3\nMelee: Strength +1\nDexterity d8 +1 +2 +3\nAcrobatics: Dexterity +2\nConstitution d6 +1 +2\nFortitude: Constitution +2\nIntelligence d6 +1 +2\nWisdom d8 +1 +2 +3\nPerception: Wisdom +1\nCharisma d6 +1 +2',
    powers:
      'For your combat check, you may recharge a card to use Acrobatics or Melee + 1d6 ([ ] 1d10 and add the Magic trait) plus the card\u2019s level and add the Bludgeoning and Melee traits.\n\nOn your combat or Acrobatics check, you may freely play 1 blessing ([ ] or 2 blessings).\n\nWhen you play a blessing on your check, you may recharge it instead of discarding it.\n\nWhen you suffer Combat ([ ] or any) damage, reduce it by 1.',
    number: '15',
  }),
  blankCard({
    name: 'Kaelen',
    type: 'character-role',
    level: '0',
    roleName: 'Dedicant of the Still Mind',
    flavor: 'Knowing yourself means first knowing everything else.',
    handSize: '5 6 7 8',
    powers:
      'For your combat check, you may recharge a card to use Acrobatics or Melee + 1d6 ([ ] 1d10 and add the Magic trait) plus the card\u2019s level ([ ] +1d4) and add the Bludgeoning and Melee traits.\n\nOn your combat or Acrobatics check, you may freely play 1 blessing ([ ] or 2 blessings).\n\nWhen you play a blessing on your check, you may recharge it instead of discarding it. ([ ] If it is a blessing of the Still Mind, you may shuffle it into your deck instead.)\n\nWhen you suffer Combat ([ ] or any) damage, reduce it by 1.\n\n[ ] On your check, if 2 or more of your dice show the same number, add 3.\n\n[ ] On your check, you may reroll 1s ([ ] and 2s).\n\n[ ] When you gain a skill feat or card feat, you may additionally erase a feat of that type to gain another feat of that type.',
    number: '16',
  }),
  blankCard({
    name: 'Corvin',
    type: 'character-front',
    level: '0',
    flavor: 'A wizard beset by an inability to memorize spells, Corvin serves as a soldier, spy, or ambassador for the nobles of the free cities. The infernal House of Morrow often calls upon Count Valemont, though he often sends his bodyguard Dravik to heed their call.',
    favoredCard: 'Weapon or Spell',
    cohort: 'Dravik',
    characterDeck: parseCharacterDeck('Weapon 1 2; Spell 5 6 7 8; Armor 0 1; Item 3 4 5; Ally 3 4 5; Blessing 3 4'),
    number: '17',
  }),
  blankCard({
    name: 'Corvin',
    type: 'character-skills',
    level: '0',
    traits: ['Half-Elf', 'Wizard'],
    handSize: '6 7',
    proficiencies: 'Arcane, Sword',
    skills: 'Strength d6 +1\nDexterity d8 +1 +2 +3 +4\nAcrobatics: Dexterity +1\nConstitution d4 +1\nIntelligence d12 +1 +2 +3 +4\nArcane: Intelligence +2\nKnowledge: Intelligence +2\nWisdom d6 +1 +2 +3\nPerception: Wisdom +1\nCharisma d6 +1 +2',
    powers: 'On your check to recharge a spell, you automatically fail.\n\nBefore you reset, you may recharge an Arcane spell ([ ] or 2 Arcane spells) from your discards.\n\nOn a local check at an Urban location, you may recharge a card to add 1d4 ([ ]+1).\n\n[ ] At the start of your turn, you may draw up to # cards, then recharge that number of cards.',
    number: '18',
  }),
  blankCard({
    name: 'Corvin',
    type: 'character-role',
    level: '0',
    roleName: 'Scion of the Empire',
    flavor: 'He knows people in high places. And in low places. Basically every place.',
    handSize: '6 7 8',
    proficiencies: 'Arcane, Sword',
    powers: 'On your check to recharge a spell, you automatically fail.\n\nBefore you reset, you may recharge an Arcane spell ([ ] or 2 Arcane spells) ([ ] or an ally that lists Diplomacy in its check to acquire) from your discards.\n\nOn a local check at an Urban location, you may recharge a card to add 1d4 ([ ]+1). ([ ] If the card you recharge is a Diplomacy or Finesse card, add its level.)\n\n[ ] At the start of your turn, you may draw up to # ([ ]+2) cards, then recharge that number of cards.\n\n[ ] On your check to acquire a Finesse or Magic boon ([ ] or on your check that invokes Finesse or Poison), add 1d4.\n\n[ ] On another character’s check ([ ] or your check), when you play an ally that would add 1 or more dice, you may add 1d12 instead of the normal dice.',
    number: '19',
  }),
  blankCard({
    name: 'Corvin',
    type: 'character-role',
    level: '0',
    roleName: 'Academy Graduate',
    flavor: 'Death comes for the ill-educated.',
    handSize: '6 7 8 9',
    proficiencies: 'Arcane, Sword',
    powers: 'On your check to recharge a spell, you automatically fail.\n\nBefore you reset, you may recharge an Arcane spell ([ ] or 2 Arcane spells) from your discards.\n\nOn a local check at an Urban location, you may recharge a card to add 1d4 ([ ]+1). ([ ] If it is an Arcane card, add its level, and you may add each of its traits.)\n\n[ ] At the start of your turn, you may draw up to # cards, then recharge that number of cards ([ ] or you may reload that number of cards instead).\n\n[ ] On your check that has a trait matching the adventure’s omen suit, you may recharge ([ ] or reload) a spell or a Omen boon to use Arcane instead of the normal skill.\n\n[ ] You may bury a spell or a Omen boon from your hand or discards to reload or recharge ([ ] or draw) an Arcane spell from your discards.',
    number: '20',
  }),
  blankCard({
    name: 'Dravik',
    type: 'cohort',
    level: '0',
    traits: ['Human', 'Fighter'],
    powers: 'On a local combat check, recharge to add 1d6 and the Melee trait.\n\nWhen a local character would suffer Combat damage, discard to reduce it by 2.',
    flavor: 'The count’s bodyguard does not ask questions.',
    number: '21',
  }),
  blankCard({
    name: 'Ghostlamp',
    type: 'character-role-alt-front',
    level: '0',
    powers:
      'This role card adds to your existing character card\u2019s proficiencies, hand size, and powers rather than replacing them. When you gain a power feat, you may choose it from either your character or role card.',
    number: '22',
  }),
  blankCard({
    name: 'Ghostlamp',
    type: 'character-role-alt',
    level: '0',
    roleName: 'Hero of the City',
    flavor: 'Heroes die. Legends live forever.',
    handSize: '[ ] +1 [ ] +2',
    proficiencies: 'Weapon',
    powers: 'You may add Ghostlamp cards to your deck list in addition to your other cards.\n\nAfter drawing your starting hand, draw 3 additional cards, then set aside 3 cards; these cards are your kit. At the start of your turn, you may exchange a card in your hand with a card in your kit.\n\n[ ] When you would recharge, shuffle, discard, or bury a boon for your character or role power, you may reload a Ghostlamp boon instead.\n\n[ ] On your Acrobatics or Stealth check, you may discard a card to reroll 1 die ([ ] or 2 dice).\n\n[ ] When another local character would encounter a monster ([ ] or an Obstacle, Skirmish, or Trap barrier), you may discard a card to encounter it instead ([ ] and add 1d6 to your checks against it).\n\n[ ] You may avenge an encounter with a bane at any location by discarding a card. If it is distant, move to that location first.\n\n[ ] Gain the skills Acrobatics: Dexterity +3, Stealth: Dexterity +3, and Diplomacy: Charisma +3.',
    number: '23',
  }),
  blankCard({
    name: 'Captain Hollis',
    type: 'supporter',
    level: '1',
    traits: ['Human', 'Soldier'],
    powers: 'On a local combat check, bury to add 1d8.\n\nWhen a local character would suffer Combat damage, bury to reduce it to 0.',
    flavor: '"Hold the line. I\'ve got the rest."',
    number: '24',
  }),
  blankCard({
    name: 'Haunted',
    type: 'scourge',
    level: '0',
    powers: 'On your check, you may not play blessings.\n\nAt the end of your turn, you may succeed at a Wisdom or Divine 7 check to remove this scourge.',
    number: '25',
  }),
  blankCard({
    name: 'Signs of the Storm',
    type: 'wildcard',
    level: '1',
    wildcard: parseWildcard(
      '# Storm of Clouds\nWhen a bane has the Elemental trait, the difficulty of each check to defeat it is increased by 2.\n' +
        '# Storm of Fog\nWhen you explore, you may first examine the top card of your location.\n' +
        '# Storm of Hail\nAt the end of your turn, if you are at a location with the Wilderness trait and you did not close it this turn, suffer 1 Cold damage.\n' +
        '# Storm of Lightning\nWhen you play a spell on your combat check, add 1d4 and the Electricity trait.\n' +
        '# Storm of Rain\nWhen you fail a check to acquire a boon, recharge a random card from your hand.\n' +
        '# Storm of Wind\nAfter you move, you may discard a card to move again.',
    ),
    number: '26',
  }),
  blankCard({
    name: 'Low-Level Story Bane Roster',
    type: 'bane-roster',
    level: '',
    roster: parseRoster(
      [
        'Bandit | Beast | Hazard | Noble | Plague | Trickster',
        'Marrow and the Gutter Twins (0) | Bog Eel (0) | Loose Cart (0) | Tax Collector (1) | Rat Swarm (1) | Gremlin (1)',
        'Thug (0) | Giant Crab (0) | Runaway (1) | Corrupt Magistrate (1) | Grave Golem (1) | Lady Veyra (2)',
        'Fenwick Ashlow (1) | Chitterfang (1) | Pickpockets (1) | Doctor Holloway (2) | Daughter of Rot (2) | Imp (2)',
        'Snag (1) | Werewolf (1) | Rioting Crowd (1) | Gate Guard (2) | Bone Daemon (2) | Shapeshifter (3)',
        'Mira Coldwater (2) | Bog Champion (2) | Blood Fog (2) | Court Physician (2) | Plague Zombie (2) | Rakshasa (3)',
        'Old Tobin (3) | Grizzlejaw (2) | Brawl at the Docks (3) | The Ferryman (3) | Lord Kessel (2) | Mirror Thief (3)',
      ].join('\n'),
    ),
    powers: 'When # is 3 or less, use this roster. Levels are listed in parentheses. If you randomly choose a story bane of a level higher than #, randomly choose a different one.',
    number: '27',
  }),
]

type SampleField = 'check' | 'powers' | 'flavor' | 'toClose' | 'whenClosed' | 'level'

const OUTDATED_SAMPLE_TEXT: Record<string, Partial<Record<SampleField, string[]>>> = {
  Longsword: {
    powers: [
      'For your Strength or Melee combat check, reveal to add 1d8.\n\nIf proficient, you may additionally discard to add another 1d8.',
      'Reveal this card to add 1d8 to your **Strength** or **Melee** combat check.\n\nYou may additionally **discard** this card to add another 1d8.',
    ],
  },
  'Shocking Grasp': {
    check: ['Arcane 6'],
    powers: [
      'Banish this card to determine your skill for a combat check against a local bane; use your **Arcane** skill + 2d4.\n---\n*Recharge this card if you are proficient.*',
    ],
  },
  'Goblin Raider': {
    check: ['Combat 9'],
    powers: [
      'Vulnerable to Fire.\n\nBefore acting, succeed at a Dexterity or Perception 6 check or bury the top card of your deck.\n\nIf undefeated, shuffle this monster into a random open location.',
      'Before acting, bury the top card of your deck.\n\nIf undefeated, add 1d4 to the difficulty of the next check against this card.',
      'Before you act, bury the top card of your deck.\n---\nIf undefeated, the next character to encounter this card at this location adds 1d4 to the difficulty.',
    ],
    flavor: ['They sing while they burn things. Badly.'],
  },
  'Collapsing Bridge': {
    check: ['Dexterity or Acrobatics 10\nStrength 12'],
    powers: ['If undefeated, suffer 1d4 Combat damage and **end your exploration**.'],
  },
  Marrow: {
    powers: [
      'Immune to Poison.\n\nBefore acting, succeed at a Perception 6 check or discard a random card.\n\nIf undefeated, shuffle this card into a random open location.',
    ],
  },
  'Rioting Crowd': {
    powers: [
      'Before acting, each local character must succeed at a Dexterity or Acrobatics 6 check or suffer 1 Combat damage.\n\nIf undefeated, shuffle this barrier into a random open location.',
    ],
  },
  'Old Mill': {
    toClose: ['Succeed at a Strength 8 check.'],
    whenClosed: ['Each character may draw a card.'],
  },
  Dravik: { level: [''] },
  Haunted: { level: [''] },
  Pitch: { level: [''] },
  'Choking Smoke': { level: [''] },
  Ghostlamp: { level: [''] },
  'Ember Pact': { level: [''] },
}

export function upgradeSampleCards(cards: Card[], samples: Card[] = SAMPLE_CARDS): number {
  let changed = 0
  for (const card of cards) {
    const outdated = OUTDATED_SAMPLE_TEXT[card.name]
    const current = samples.find((s) => s.name === card.name)
    if (!outdated || !current) continue
    for (const field of Object.keys(outdated) as SampleField[]) {
      if (outdated[field]!.includes(card[field].trim())) {
        card[field] = current[field]
        changed++
      }
    }
  }
  return changed
}
