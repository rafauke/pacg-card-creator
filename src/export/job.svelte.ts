import { setStatus } from '../state.svelte'
import { nextPaint, progressText, type OnProgress } from './progress'

export const exportJob = $state({ text: '' })

export async function runExport(label: string, job: (onProgress: OnProgress) => Promise<string | void>) {
  if (exportJob.text) return
  exportJob.text = progressText(label, 0, 0)
  const start = performance.now()
  try {
    const message = await job((done, total) => {
      exportJob.text = progressText(label, done, total)
      return nextPaint()
    })
    setStatus(message ?? `${label} done in ${((performance.now() - start) / 1000).toFixed(1)}s`)
  } catch (e) {
    setStatus(`${label} failed: ${(e as Error).message}`)
  } finally {
    exportJob.text = ''
  }
}
