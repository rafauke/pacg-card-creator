import '@fontsource/fira-sans-condensed/400.css'
import '@fontsource/fira-sans-condensed/400-italic.css'
import '@fontsource/fira-sans-condensed/700.css'
import '@fontsource/fira-sans-condensed/700-italic.css'
import '@fontsource/fira-sans-condensed/900.css'

export const FIRST_EDITION_FONT = 'Fira Sans Condensed'

let ready: Promise<void> | null = null

export function firstEditionFontsReady(): Promise<void> {
  ready ??= Promise.all(['400', 'italic 400', '700', 'italic 700', '900'].map((style) => document.fonts.load(`${style} 16px "${FIRST_EDITION_FONT}"`))).then(() => undefined)
  return ready
}
