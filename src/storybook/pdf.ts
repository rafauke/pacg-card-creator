import { jsPDF } from 'jspdf'
import { stampCreator } from '../export/credit'
import type { OnProgress } from '../export/progress'
import { pageMarkup, type StoryLayout, type StoryPage } from './markdown'
import { STORY_PAGE_SIZES, type StoryPageSize } from './pageSize'
import { rasterizePage } from './raster'
import type { StoryColors } from './colors'

const PDF_DPI = 300

export async function storybookPdf(
  pages: StoryPage[],
  opts: { pageSize: StoryPageSize; lowInk: boolean; layout: StoryLayout; colors?: StoryColors },
  onProgress?: OnProgress,
): Promise<Blob> {
  const { w, h } = STORY_PAGE_SIZES[opts.pageSize]
  const pdf = new jsPDF({ unit: 'mm', format: [w, h], orientation: 'portrait', compress: true })
  stampCreator(pdf, 'Storybook')
  const pxPerMm = 96 / 25.4
  await document.fonts.ready
  for (let i = 0; i < pages.length; i++) {
    if (i > 0) pdf.addPage([w, h], 'portrait')
    const canvas = await rasterizePage(pageMarkup(pages[i], i, opts), w * pxPerMm, h * pxPerMm, PDF_DPI / 96)
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, w, h, undefined, 'FAST')
    await onProgress?.(i + 1, pages.length)
  }
  return pdf.output('blob')
}
