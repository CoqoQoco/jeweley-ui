import dayjs from 'dayjs'

import { initPdfMake } from '@/services/utils/pdf-make'
import {
  createPreviewWatermark,
  INVOICE_WATERMARK_OPACITY
} from '@/services/helper/pdf/shared/pdf-watermark.js'

import { layoutModel, A4_WIDTH_PT, A4_HEIGHT_PT, MARGIN_PT, NOTE_AREA_PT } from './fit-layout.js'
import { ASCENT_EM, textWidth, wrapToWidth } from './text-metrics.js'

const NOTE_COLOR = '#888888'
const NOTE_FONT_SIZE = 9
const NOTE_GAP_PT = 8
const OVERFLOW_GAP_PT = 6
const OVERFLOW_LINE_EM = 1.1
const MIN_OVERFLOW_PT = 6
const WIDTH_SLACK_PT = 0.5
const PRINT_FONT = 'THSarabunNew'

const NO_PADDING_LAYOUT = {
  hLineWidth: () => 0,
  vLineWidth: () => 0,
  paddingLeft: () => 0,
  paddingRight: () => 0,
  paddingTop: () => 0,
  paddingBottom: () => 0
}

const round = (n) => Math.round(n * 100) / 100

const textNode = (text, size, bold) => ({ text, fontSize: size, bold, lineHeight: 1, noWrap: true })

const buildCell = (c) => {
  const y = round(c.baseline - ASCENT_EM * c.fitted)
  const style = textNode(c.text, c.fitted, c.bold)
  if (!c.right) return { ...style, absolutePosition: { x: round(c.ax), y } }

  const width = round(textWidth(c.text, c.fitted, c.bold) + WIDTH_SLACK_PT)
  return {
    absolutePosition: { x: round(c.ax - width), y },
    table: { widths: [width], body: [[{ ...style, alignment: 'right' }]] },
    layout: NO_PADDING_LAYOUT
  }
}

// texts too long for their own line are wrapped under the page content
const buildOverflow = (cells, itemPt, top) => {
  const maxWidth = A4_WIDTH_PT - 2 * MARGIN_PT
  const room = A4_HEIGHT_PT - NOTE_AREA_PT - top
  let size = itemPt
  let lines = []
  for (;;) {
    lines = cells.flatMap((c) =>
      wrapToWidth(c.text, size, c.bold, maxWidth).map((text) => ({ text, bold: c.bold }))
    )
    if (lines.length * size * OVERFLOW_LINE_EM <= room || size <= MIN_OVERFLOW_PT) break
    size = Math.max(MIN_OVERFLOW_PT, size - 0.5)
  }
  return {
    bottom: top + lines.length * size * OVERFLOW_LINE_EM,
    nodes: lines.map((line, i) => ({
      ...textNode(line.text, round(size), line.bold),
      absolutePosition: { x: MARGIN_PT, y: round(top + i * size * OVERFLOW_LINE_EM) }
    }))
  }
}

export const buildPrintModelA4DocDefinition = (model, { generatedAt = new Date() } = {}) => {
  const layout = layoutModel(model)
  const noteText = `ฉบับตรวจ ไม่ใช่เอกสารจริง · พิมพ์เมื่อ ${dayjs(generatedAt).format(
    'DD/MM/YYYY HH:mm'
  )}`

  const content = []
  for (let page = 0; page < layout.pageCount; page++) {
    content.push({ text: ' ', fontSize: 1, ...(page > 0 ? { pageBreak: 'before' } : {}) })
    layout.cells.filter((c) => c.page === page).forEach((c) => content.push(buildCell(c)))

    let bottom = layout.bottom
    const overflow = layout.overflow.filter((c) => c.page === page)
    if (overflow.length) {
      const block = buildOverflow(overflow, layout.itemPt, bottom + OVERFLOW_GAP_PT)
      content.push(...block.nodes)
      bottom = block.bottom
    }

    content.push({
      absolutePosition: {
        x: 0,
        y: round(Math.min(bottom + NOTE_GAP_PT, A4_HEIGHT_PT - NOTE_AREA_PT + NOTE_GAP_PT))
      },
      table: {
        widths: [A4_WIDTH_PT],
        body: [
          [{ text: noteText, fontSize: NOTE_FONT_SIZE, color: NOTE_COLOR, alignment: 'center' }]
        ]
      },
      layout: NO_PADDING_LAYOUT
    })
  }

  return {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: 0,
    defaultStyle: { font: PRINT_FONT },
    watermark: createPreviewWatermark({ opacity: INVOICE_WATERMARK_OPACITY }),
    content
  }
}

export const downloadPrintModelA4Pdf = (model, { fileName = 'invoice-ฉบับตรวจ.pdf' } = {}) => {
  const pdfMake = initPdfMake()
  pdfMake.createPdf(buildPrintModelA4DocDefinition(model)).download(fileName)
}
