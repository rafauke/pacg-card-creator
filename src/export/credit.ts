import type { jsPDF } from 'jspdf'

export const SITE = 'editor.pacg.fans'
export const MADE_WITH = `Made with ${SITE}`

export function stampCreator(pdf: jsPDF, title: string) {
  pdf.setProperties({ title, creator: SITE })
}

export function drawMadeWith(pdf: jsPDF, pageW: number, pageH: number, marginMm: number) {
  const sizePt = 6
  const y = pageH - marginMm / 2 + sizePt * 0.35278 * 0.35
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(sizePt)
  pdf.setTextColor(120)
  pdf.text(MADE_WITH, pageW / 2, y, { align: 'center' })
}
