import type { Edition } from '../cardTypes'
import { firstEditionTemplate } from './firstEditionTemplate'
import { openTemplate } from './openTemplate'
import { pacg2eTemplate } from './pacg2eTemplate'
import type { CardTemplate } from './template'

export const TEMPLATES: CardTemplate[] = [pacg2eTemplate, openTemplate, firstEditionTemplate]

export function templateFor(id: string): CardTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? pacg2eTemplate
}

export function templatesOf(edition: Edition): CardTemplate[] {
  return TEMPLATES.filter((t) => t.edition === edition)
}

export function templateIdIn(edition: Edition, preferred: string): string {
  const current = templateFor(preferred)
  return current.edition === edition ? current.id : templatesOf(edition)[0].id
}
