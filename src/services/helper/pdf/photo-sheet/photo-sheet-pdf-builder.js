// PhotoSheetPdfBuilder — ใบรูปอย่างเดียว: หัวกระดาษมีแค่เลขเอกสาร + เลขหน้า, รูปสินค้าตามจำนวนต่อหน้าที่เลือก
// caption 'mold' = "{ลำดับ}) {รหัสแม่พิมพ์}" (SO / Quotation / Invoice) · 'fair' = "No. {ลำดับ}" + "QTY: {จำนวน}" (เอกสารส่งออกงานแฟร์)

import { initPdfMake } from '@/services/utils/pdf-make'
import { normalizeDocNo } from '@/services/helper/pdf/photo-sheet/photo-sheet-doc-no.js'

const FONT = 'THSarabunNew'
export const PHOTO_SHEET_LAYOUTS = [
  { n: 12, cols: 3, rows: 4 },
  { n: 16, cols: 4, rows: 4 },
  { n: 20, cols: 4, rows: 5 },
  { n: 30, cols: 5, rows: 6 },
  { n: 42, cols: 6, rows: 7 }
]
export const DEFAULT_PER_PAGE = 16
export const PHOTO_SHEET_COLS = 4

const PAGE_WIDTH_A4 = 595.28
const PAGE_HEIGHT_A4 = 841.89
const PAGE_MARGIN = 30
const PAGE_MARGIN_TOP = 60
const HEADER_TOP = 20
const COLUMN_GAP = 10
const ROW_GAP = 10
const CAPTION_TOP = 3
const CAPTION_LINE_FACTOR = 1.4
const CAPTION_FONT = 12
const CAPTION_FONT_MIN = 7
const HEADER_SIDE_WIDTH = 50
const HEADER_FONT_MAX = 22
const HEADER_FONT_MIN = 12
const HEADER_CHAR_WIDTH_FACTOR = 0.5
const IMAGE_PX_PER_PT = 3
const IMAGE_PX_CAP = 800

export const PHOTO_SHEET_HEADER_PREFIX_FAIR = 'INVOICE NO: '

export function computeHeaderText(text, availableWidth) {
  const full = String(text || '')
  const maxChars = Math.floor(availableWidth / (HEADER_FONT_MIN * HEADER_CHAR_WIDTH_FACTOR))
  const shown = full.length > maxChars ? `${full.slice(0, Math.max(0, maxChars - 1))}…` : full
  const fitFont = shown.length ? Math.floor(availableWidth / (shown.length * HEADER_CHAR_WIDTH_FACTOR)) : HEADER_FONT_MAX
  return { text: shown, fontSize: Math.max(HEADER_FONT_MIN, Math.min(HEADER_FONT_MAX, fitFont)) }
}

export function computeImageMaxPx(perPage, captionMode = 'mold') {
  return Math.min(IMAGE_PX_CAP, Math.ceil(computePhotoSheetLayout(perPage, captionMode).imageBox * IMAGE_PX_PER_PT))
}

export function buildPhotoCaption(seq, moldCode) {
  return `${seq}) ${moldCode || ''}`
}

export function chunkRows(list, size = PHOTO_SHEET_COLS) {
  const rows = []
  for (let i = 0; i < list.length; i += size) rows.push(list.slice(i, i + size))
  return rows
}

export function findPhotoSheetLayout(perPage) {
  return PHOTO_SHEET_LAYOUTS.find((l) => l.n === Number(perPage)) || PHOTO_SHEET_LAYOUTS.find((l) => l.n === DEFAULT_PER_PAGE)
}

/**
 * คำนวณขนาดรูป/แถวของแต่ละ layout ให้ rows × cellHeight ไม่เกินความสูงหน้าที่ใช้ได้ และ cols ไม่เกินความกว้าง
 */
export function computePhotoSheetLayout(perPage, captionMode = 'mold') {
  const { n, cols, rows } = findPhotoSheetLayout(perPage)
  const usableWidth = PAGE_WIDTH_A4 - PAGE_MARGIN * 2
  const usableHeight = PAGE_HEIGHT_A4 - PAGE_MARGIN_TOP - PAGE_MARGIN
  const columnGap = cols > 4 ? Math.round(COLUMN_GAP * 0.6) : COLUMN_GAP
  const rowGap = rows > 5 ? Math.round(ROW_GAP * 0.6) : ROW_GAP
  const captionFont = Math.max(CAPTION_FONT_MIN, cols > 4 ? CAPTION_FONT - (cols - 4) * 1.5 : CAPTION_FONT)
  const captionLines = captionMode === 'fair' ? 2 : 1
  const captionHeight = Math.ceil(captionLines * captionFont * CAPTION_LINE_FACTOR) + CAPTION_TOP
  const cellWidth = (usableWidth - columnGap * (cols - 1)) / cols
  const maxBoxByHeight = Math.floor(usableHeight / rows - rowGap - captionHeight)
  const imageBox = Math.min(Math.floor(cellWidth), maxBoxByHeight)
  const cellHeight = imageBox + captionHeight + rowGap
  return {
    perPage: n,
    cols,
    rows,
    columnGap,
    rowGap,
    captionFont,
    captionHeight,
    cellWidth,
    imageBox,
    cellHeight,
    usableWidth,
    usableHeight
  }
}

/**
 * แปลงรายการของเอกสารเป็นรายการสำหรับใบรูป — รหัสแม่พิมพ์ = mold ถอยไป productNumber (เหมือน formatItemStyleCode)
 * seqFromItemNo = true: ลำดับ = item.itemNo (ถ้ามี) ไม่งั้น index+1
 */
export function toPhotoSheetItems(items, { seqFromItemNo = false } = {}) {
  return (items || []).map((item, index) => ({
    seq: seqFromItemNo ? (item?.itemNo ?? index + 1) : index + 1,
    qty: item?.qty ?? '',
    moldCode: item?.mold || item?.productNumber || item?.stockNumberOrigin || item?.stockNumber || '',
    imageBase64: item?.imageBase64 || null,
    imagePath: item?.imageBlobPath || item?.imagePath || null
  }))
}

export class PhotoSheetPdfBuilder {
  constructor({ docNo, items, perPage = DEFAULT_PER_PAGE, captionMode = 'mold' }) {
    this.docNo = normalizeDocNo(docNo)
    this.items = Array.isArray(items) ? items : []
    this.captionMode = captionMode === 'fair' ? 'fair' : 'mold'
    this.layout = computePhotoSheetLayout(perPage, this.captionMode)
  }

  buildCaption(item) {
    const { captionFont } = this.layout
    if (this.captionMode === 'fair') {
      return [
        { text: `No. ${item.seq ?? ''}`, bold: true, fontSize: captionFont, alignment: 'center', margin: [0, CAPTION_TOP, 0, 0] },
        { text: `QTY: ${item.qty ?? ''}`, fontSize: Math.max(CAPTION_FONT_MIN, captionFont - 1), alignment: 'center' }
      ]
    }
    return [
      { text: buildPhotoCaption(item.seq, item.moldCode), fontSize: captionFont, alignment: 'center', margin: [0, CAPTION_TOP, 0, 0] }
    ]
  }

  buildCell(item) {
    if (!item) return { text: '', width: '*' }
    const box = this.layout.imageBox
    const raw = item.imageBase64
    const dataUrl = raw ? (raw.startsWith('data:image') ? raw : `data:image/png;base64,${raw}`) : null
    return {
      width: '*',
      stack: [
        dataUrl
          ? { image: dataUrl, fit: [box, box], alignment: 'center' }
          : {
              canvas: [{ type: 'rect', x: 0, y: 0, w: box, h: box, lineColor: '#cccccc', lineWidth: 0.5 }],
              alignment: 'center'
            },
        ...this.buildCaption(item)
      ]
    }
  }

  buildRows() {
    const { cols, perPage, columnGap, rowGap } = this.layout
    const rows = []
    const rowChunks = chunkRows(this.items, cols)
    const rowsPerPage = perPage / cols
    rowChunks.forEach((rowItems, index) => {
      const columns = rowItems.map((it) => this.buildCell(it))
      while (columns.length < cols) columns.push({ text: '', width: '*' })
      const row = { columns, columnGap, unbreakable: true, margin: [0, 0, 0, rowGap] }
      const isLastOfPage = (index + 1) % rowsPerPage === 0
      if (isLastOfPage && index < rowChunks.length - 1) row.pageBreak = 'after'
      rows.push(row)
    })
    return rows
  }

  buildHeader(currentPage, pageCount) {
    const docText = this.docNo ? (this.captionMode === 'fair' ? `${PHOTO_SHEET_HEADER_PREFIX_FAIR}${this.docNo}` : this.docNo) : ''
    const available = PAGE_WIDTH_A4 - PAGE_MARGIN * 2 - HEADER_SIDE_WIDTH * 2
    const head = computeHeaderText(docText, available)
    return {
      margin: [PAGE_MARGIN, HEADER_TOP, PAGE_MARGIN, 0],
      columns: [
        { text: '', width: HEADER_SIDE_WIDTH },
        { text: head.text, fontSize: head.fontSize, bold: true, noWrap: true, alignment: 'center', width: '*' },
        { text: pageCount ? `${currentPage}/${pageCount}` : '', fontSize: 10, alignment: 'right', width: HEADER_SIDE_WIDTH }
      ]
    }
  }

  getDocDefinition() {
    return {
      pageSize: 'A4',
      pageMargins: [PAGE_MARGIN, PAGE_MARGIN_TOP, PAGE_MARGIN, PAGE_MARGIN],
      defaultStyle: { font: FONT, fontSize: 12 },
      header: (currentPage, pageCount) => this.buildHeader(currentPage, pageCount),
      content: this.buildRows()
    }
  }

  generatePDF() {
    return initPdfMake().createPdf(this.getDocDefinition())
  }
}
