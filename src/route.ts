export type Ref = { id: string; name?: string }

export type Route =
  | { mode: 'cards'; set?: Ref; card?: Ref }
  | { mode: 'storybook' | 'journal'; book?: Ref }

export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
}

function parseRef(part: string | undefined): Ref | undefined {
  if (!part) return undefined
  const dash = part.indexOf('-')
  return dash < 0 ? { id: part } : { id: part.slice(0, dash), name: part.slice(dash + 1) }
}

function formatRef(ref: Ref | undefined): string | undefined {
  if (!ref?.id) return undefined
  const slug = ref.name ? slugify(ref.name) : ''
  return slug ? `${ref.id}-${slug}` : ref.id
}

export function parseRoute(hash: string): Route | null {
  const [mode, a, b] = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
  if (mode === 'cards') return { mode, set: parseRef(a), card: parseRef(b) }
  if (mode === 'storybook' || mode === 'journal') return { mode, book: parseRef(a) }
  return null
}

export function formatRoute(route: Route): string {
  const parts = route.mode === 'cards' ? [route.mode, formatRef(route.set), route.set ? formatRef(route.card) : undefined] : [route.mode, formatRef(route.book)]
  return '#/' + parts.filter((p): p is string => !!p).map(encodeURIComponent).join('/')
}

export function isBigMove(from: Route | null, to: Route): boolean {
  if (!from || from.mode !== to.mode) return true
  if (to.mode === 'cards') return from.mode === 'cards' && from.set?.id !== to.set?.id
  return from.mode !== 'cards' && from.book?.id !== to.book?.id
}
