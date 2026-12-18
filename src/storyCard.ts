export interface ScenarioLocation {
  players: string
  name: string
}

const DEFAULT_PLAYERS = ['1', '1', '1', '2', '3', '4', '5', '6']
const WITH_PLAYERS = /^(\d+(?:\s*[-\u2013]\s*\d+)?)\s+(.+)$/

export function listLines(list: string): string[] {
  return list.split('\n').map((line) => line.trim()).filter(Boolean)
}

export function scenarioLocations(list: string): ScenarioLocation[] {
  return listLines(list).map((line, i) => {
    const m = line.match(WITH_PLAYERS)
    return m ? { players: m[1].replace(/\s*-\s*/, '\u2013'), name: m[2] } : { players: DEFAULT_PLAYERS[i] ?? '', name: line }
  })
}

export function villainLine(villain: string, word = (english: string) => english): string {
  const name = villain.trim() || word('None')
  return `${word(name.includes(',') ? 'Villains' : 'Villain')}: ${name}`
}

export interface StoryFields {
  list: string
  listHint: string
  during?: string
}

export const STORY_FIELDS: Record<string, StoryFields> = {
  scenario: { list: 'Henchmen', listHint: 'One per line, in the order they go into the location decks.', during: 'During This Scenario' },
  'scenario-back': { list: 'Locations', listHint: 'One per line. They get 1, 1, 1, 2, 3, 4, 5 and 6 players, in that order. Start a line with your own number to change it, like "1-6 Death Zone".' },
  adventure: { list: 'Scenarios', listHint: 'One per line, in order.', during: 'During This Adventure' },
  'adventure-path': { list: 'Adventures', listHint: 'One per line, in order.', during: 'During This Adventure Path' },
}
