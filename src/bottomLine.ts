import type { Card, Settings } from './types'

export const COMMUNITY_USE_LINE = 'This fan creation uses the Paizo Community Use Policy: paizo.com/licenses/communityuse'

type LineSettings = Pick<Settings, 'licenseLine' | 'hideBottomLine'>

export function setBottomLine(settings: LineSettings): string {
  if (settings.hideBottomLine) return ''
  return settings.licenseLine.trim() || COMMUNITY_USE_LINE
}

export function cardBottomLine(card: Pick<Card, 'licenseLine'> | undefined, settings: LineSettings): string {
  return card?.licenseLine.trim() || setBottomLine(settings)
}
