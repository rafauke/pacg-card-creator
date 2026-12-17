import { MADE_WITH } from './export/credit'
import type { Card, Settings } from './types'

type LineSettings = Pick<Settings, 'licenseLine' | 'hideBottomLine'>

export function setBottomLine(settings: LineSettings): string {
  if (settings.hideBottomLine) return ''
  return settings.licenseLine.trim() || MADE_WITH
}

export function cardBottomLine(card: Pick<Card, 'licenseLine'> | undefined, settings: LineSettings): string {
  return card?.licenseLine.trim() || setBottomLine(settings)
}
