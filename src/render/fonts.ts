import '@fontsource/oswald/300.css'
import '@fontsource/oswald/400.css'
import '@fontsource/oswald/500.css'
import '@fontsource/oswald/700.css'

export const LABEL_FONT = 'Oswald'

let ready: Promise<void> | null = null

export function fontsReady(): Promise<void> {
  ready ??= Promise.all([
    document.fonts.load(`300 16px "${LABEL_FONT}"`),
    document.fonts.load(`400 16px "${LABEL_FONT}"`),
    document.fonts.load(`500 16px "${LABEL_FONT}"`),
    document.fonts.load(`700 16px "${LABEL_FONT}"`),
  ]).then(() => undefined)
  return ready
}
