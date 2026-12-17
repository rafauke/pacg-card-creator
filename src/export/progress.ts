export type OnProgress = (done: number, total: number) => void | Promise<void>

const NO_FRAME_FALLBACK_MS = 30

export function nextPaint(): Promise<void> {
  if (document.hidden) return Promise.resolve()
  return new Promise((resolve) => {
    const fallback = setTimeout(resolve, NO_FRAME_FALLBACK_MS)
    requestAnimationFrame(() => {
      clearTimeout(fallback)
      setTimeout(resolve)
    })
  })
}

export function progressText(label: string, done: number, total: number): string {
  return total ? `${label}: ${done} of ${total}` : `${label}...`
}
