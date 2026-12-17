import { describe, expect, it } from 'vitest'
import { jsPDF } from 'jspdf'
import { drawMadeWith, stampCreator } from '../src/export/credit'

describe('made with line', () => {
  it('prints the site under the cards and stamps it as the PDF creator', () => {
    const pdf = new jsPDF({ unit: 'mm', format: [210, 297], orientation: 'portrait', compress: false })
    stampCreator(pdf, 'Card sheets')
    drawMadeWith(pdf, 210, 297, 15.15)
    const out = pdf.output()
    expect(out).toContain('(Made with editor.pacg.fans) Tj')
    expect(out).toContain('/Creator (editor.pacg.fans)')
  })
})
