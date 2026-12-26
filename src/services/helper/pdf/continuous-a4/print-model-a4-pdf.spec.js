/* global Buffer */
import { describe, it, expect } from 'vitest'
import PdfPrinter from 'pdfmake'

import { vfs } from '@/assets/fonts/pdf-fonts.js'
import { buildBillPrintModel } from '@/services/helper/print/bill-print-model-builder.js'
import { buildVatPrintModel } from '@/services/helper/print/vat-print-model-builder.js'
import { VAT_LAYOUT_DEFAULTS } from '@/services/helper/print/vat-layout-defaults.js'

import { buildPrintModelA4DocDefinition } from './print-model-a4-pdf.js'
import { layoutModel, A4_WIDTH_PT, A4_HEIGHT_PT } from './fit-layout.js'
import { textWidth } from './text-metrics.js'

const generatedAt = new Date(2026, 10, 14, 9, 5)

// the font object pdfmake itself measures with
const loadFont = (name) => {
  const buffer = Buffer.from(vfs[name], 'base64')
  const printer = new PdfPrinter({ Test: { normal: buffer } })
  const doc = printer.createPdfKitDocument({ content: [], defaultStyle: { font: 'Test' } })
  return doc.font(buffer)._font.font
}
const fonts = { false: loadFont('THSarabunNew.ttf'), true: loadFont('THSarabunNew Bold.ttf') }

const PROD_BILL_LAYOUT = {
  invoiceNo: { x: 6.3, y: 0 },
  date: { x: 6.3, y: 0.3 },
  customerName: { x: 4, y: 0.95 },
  customerTaxId: { x: 4, y: 1.1 },
  customerAddress: { x: 4, y: 1.3 },
  itemsStart: { x: 0, y: 2.4 },
  itemNoX: 0.02,
  xStockNumber: 0.3,
  xProductNumber: 0.94,
  itemDescX: 1.75,
  xPriceBeforeDiscount: 2.8,
  xPriceIncludingVat: 3.5,
  itemQtyX: 3.9,
  xGoldWeight: 4.25,
  xStoneWeight: 4.63,
  xDiamondWeight: 5.1,
  xDiamondGrade: 5.99,
  itemPriceX: 6,
  itemAmountX: 6.7,
  pageNumber: { x: 6.3, y: 0.6 },
  subtotal: { x: 6.5, y: 8 },
  totalQty: { x: 3.95, y: 8 },
  vat: { x: 6.5, y: 8.5 },
  total: { x: 6.5, y: 8.9 },
  amountText: { x: 1, y: 8.9 },
  rowHeight: 0.17,
  maxRowsPerPage: 25,
  headerFontSize: 9,
  itemFontSize: 7,
  customerFontSize: 8,
  customerMaxWidth: 3.8,
  offsetX: 0,
  offsetY: 8,
  xRemark: 2,
  xSoNumber: 1,
  ySoNumber: 8.13
}

const LONG_ADDRESS =
  '1234/567 หมู่บ้านดวงแก้วธานีเฟสสองโครงการใหม่ ซอยสุขุมวิทหนึ่งร้อยเอ็ดแยกสิบสอง ถนนสุขุมวิท แขวงบางจาก เขตพระโขนง กรุงเทพมหานคร 10260 ประเทศไทย'

const buildInvoice = (count, extra = {}) => ({
  invoiceNo: 'INV-2026-001234',
  invoiceDate: '2026-12-25',
  customer: {
    name: 'บริษัท ดวงแก้ว จิวเวลรี่ เทรดดิ้ง อินเตอร์เนชั่นแนล จำกัด (สำนักงานใหญ่)',
    address: LONG_ADDRESS,
    taxId: '0105551234567'
  },
  soNumbers: ['SO-2026-00001', 'SO-2026-00002', 'SO-2026-00003'],
  items: Array.from({ length: count }, (_, i) => ({
    stockNumber: 'DK-9K-1XR-5816',
    productNumber: 'WRS240104RD3YL4',
    productNameEN: '9K PENDANT YG D/RU',
    qty: 1,
    appraisalPrice: i % 2 ? 1234567 : 250000,
    discountPercent: 10,
    goldWeight: 12.34,
    stoneWeight: 12.34,
    diamondWeight: 12.345,
    diamondGrade: 'G/VS1'
  })),
  ...extra
})

const billModel = (count = 30, extra = {}) =>
  buildBillPrintModel(buildInvoice(count, extra), PROD_BILL_LAYOUT)
const vatModel = (layoutKey, count = 30, extra = {}) =>
  buildVatPrintModel(buildInvoice(count, extra), VAT_LAYOUT_DEFAULTS[layoutKey], { layoutKey })

const LONG_REMARK = 'หมายเหตุ ลูกค้าขอแก้ขนาดแหวนและเปลี่ยนก้านต่างหู '.repeat(12)

const inkOf = (text, bold) => {
  const run = fonts[bold].layout(text)
  return {
    width: run.advanceWidth / 1000,
    top: Math.max(run.bbox.maxY, 0) / 1000,
    bottom: Math.max(-run.bbox.minY, 0) / 1000
  }
}

// boxes rebuilt from the doc definition, measured with the real font
const boxesByPage = (def) => {
  const pages = []
  for (const node of def.content) {
    if (node.text === ' ') {
      pages.push([])
      continue
    }
    const cell = node.table ? node.table.body[0][0] : node
    if (cell.text.startsWith('ฉบับตรวจ')) {
      pages[pages.length - 1].note = node.absolutePosition.y
      continue
    }
    const ink = inkOf(cell.text, !!cell.bold)
    const width = ink.width * cell.fontSize
    const left = node.table
      ? node.absolutePosition.x + node.table.widths[0] - width
      : node.absolutePosition.x
    const baseline = node.absolutePosition.y + 0.844 * cell.fontSize
    pages[pages.length - 1].push({
      text: cell.text,
      size: cell.fontSize,
      left,
      right: left + width,
      baseline,
      top: baseline - ink.top * cell.fontSize,
      bottom: baseline + ink.bottom * cell.fontSize,
      tableWidth: node.table?.widths[0],
      width
    })
  }
  return pages
}

const expectClean = (def) => {
  const problems = []
  for (const boxes of boxesByPage(def)) {
    boxes.forEach((a, i) => {
      if (a.left < 20 || a.right > A4_WIDTH_PT - 20 || a.bottom > A4_HEIGHT_PT - 28)
        problems.push(`page bounds: ${a.text}`)
      if (a.tableWidth && a.tableWidth < a.width)
        problems.push(`cell narrower than text: ${a.text}`)
      if (a.bottom > boxes.note) problems.push(`below note: ${a.text}`)
      for (const b of boxes.slice(i + 1)) {
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (x > 0.05 && y > 0.3) problems.push(`overlap: ${a.text} | ${b.text}`)
      }
    })
  }
  expect(problems).toEqual([])
}

const sizesOf = (layout, text) => layout.cells.filter((c) => c.text === text).map((c) => c.fitted)

const expectSharedBaseline = (layout) => {
  const rows = new Map()
  for (const c of layout.cells.filter((x) => !x.split)) {
    const key = `${c.page}|${c.y.toFixed(3)}`
    if (!rows.has(key)) rows.set(key, new Set())
    rows.get(key).add(c.baseline.toFixed(3))
  }
  expect([...rows.values()].every((set) => set.size === 1)).toBe(true)
}

describe('thsarabun metrics', () => {
  it.each([false, true])('matches the embedded font and never underestimates (bold=%s)', (bold) => {
    for (const text of [
      'DK-9K-1XR-5816',
      'WRS240104RD3YL4',
      '1,234,567.00',
      'AVATAR To.',
      LONG_ADDRESS
    ]) {
      const real = inkOf(text, bold).width * 100
      expect(textWidth(text, 100, bold)).toBeGreaterThanOrEqual(real - 0.01)
      expect(textWidth(text, 100, bold)).toBeLessThan(real * 1.08)
    }
  })
})

describe('buildPrintModelA4DocDefinition', () => {
  const cases = [
    ['bill', () => billModel(30, { customRemark: 'ก้าน 0.8' })],
    ['bill long remark', () => billModel(30, { customRemark: LONG_REMARK })],
    ['vat', () => vatModel('vat')],
    ['vat-v2', () => vatModel('vat-v2', 60)]
  ]

  it.each(cases)(
    '%s: readable, no overlap, inside the page, one A4 page per model page',
    (_, build) => {
      const model = build()
      const def = buildPrintModelA4DocDefinition(model, { generatedAt })
      const layout = layoutModel(model)

      expect(def.content.filter((n) => n.text === ' ')).toHaveLength(model.pages.length)
      expect(def.content.filter((n) => n.pageBreak === 'before')).toHaveLength(
        model.pages.length - 1
      )
      expect(def.content.some((n) => n.canvas)).toBe(false)
      expectClean(def)
      expectSharedBaseline(layout)
      for (const text of ['9K PENDANT YG D/RU', '1']) {
        for (const size of sizesOf(layout, text)) expect(size).toBeGreaterThanOrEqual(9)
      }
    }
  )

  it('bill: every item column is at least 9pt and uses one size on all pages', () => {
    const layout = layoutModel(billModel(60))
    const columns = new Map()
    for (const c of layout.cells.filter((x) => x.column)) {
      if (!columns.has(c.key)) columns.set(c.key, new Set())
      columns.get(c.key).add(c.fitted)
    }
    expect(columns.size).toBe(13)
    for (const sizes of columns.values()) {
      expect(sizes.size).toBe(1)
      expect([...sizes][0]).toBeGreaterThanOrEqual(8.9)
    }
  })

  it.each([40, 60])(
    'one %i-char product name leaves the other rows and the prices at full size',
    (length) => {
      const name = '9K PENDANT YG D/RU WITH SOUTH SEA PEARL AND DIAMOND HALO SET'.slice(0, length)
      const invoice = buildInvoice(25)
      invoice.items[7].productNameEN = name
      const model = buildBillPrintModel(invoice, PROD_BILL_LAYOUT)
      const normal = layoutModel(billModel(25))
      const layout = layoutModel(model)

      const others = (l) =>
        l.cells.filter(
          (c) =>
            c.column && !c.split && c.y !== layout.cells.find((x) => x.split || x.text === name).y
        )
      expect(others(layout).map((c) => c.fitted)).toEqual(others(normal).map((c) => c.fitted))
      for (const c of layout.cells.filter((x) => x.column && x.right))
        expect(c.fitted).toBeGreaterThanOrEqual(9)

      const own = layout.cells.filter((c) => c.split || c.text === name)
      expect(
        own
          .map((c) => c.text)
          .join(' ')
          .replace(/\s+/g, '')
      ).toBe(name.replace(/\s+/g, ''))
      for (const c of own) expect(c.fitted).toBeGreaterThanOrEqual(6)
      expectClean(buildPrintModelA4DocDefinition(model, { generatedAt }))
    }
  )

  it.each([
    [
      'product code and name',
      {
        productNumber: 'WRS240104RD3YL4-18K',
        productNameEN: '9K PENDANT YG D/RU WITH SOUTH SEA PEARL'
      }
    ],
    [
      'stock number and product code',
      { stockNumber: 'DK-9K-1XR-5816-SPECIAL', productNumber: 'WRS240104RD3YL4-18K-WG' }
    ]
  ])('two long cells in one row (%s) do not overlap', (_, item) => {
    const invoice = buildInvoice(25)
    Object.assign(invoice.items[7], item)
    const model = buildBillPrintModel(invoice, PROD_BILL_LAYOUT)
    expectClean(buildPrintModelA4DocDefinition(model, { generatedAt }))
    const layout = layoutModel(model)
    const drawn = [...layout.cells, ...layout.overflow]
      .map((c) => c.text)
      .join('')
      .replace(/\s+/g, '')
    for (const text of Object.values(item)) expect(drawn).toContain(text.replace(/\s+/g, ''))
  })

  it.each([
    ['thai', 'จี้ทองคำเก้าเคประดับไข่มุกน้ำเค็มล้อมเพชรน้ำหนึ่งตัวเรือนฉลุลายดอกแก้วพร้อมสร้อยคอ'],
    [
      'english',
      '9K PENDANT YG D/RU WITH SOUTH SEA PEARL AND DIAMOND HALO SET WITH MATCHING CHAIN AND EARRINGS'
    ]
  ])('a %s name too long for two lines moves under the content with its row number', (_, name) => {
    const invoice = buildInvoice(30)
    invoice.items[27].productNameEN = name
    const model = buildBillPrintModel(invoice, PROD_BILL_LAYOUT)
    expect(layoutModel(model).overflow.map((c) => c.text)).toEqual([`รายการ 28: ${name}`])
    const def = buildPrintModelA4DocDefinition(model, { generatedAt })
    expectClean(def)
    const drawn = def.content
      .map((n) => n.text || '')
      .join('')
      .replace(/\s+/g, '')
    expect(drawn).toContain(name.replace(/\s+/g, ''))
  })

  it.each(['vat', 'vat-v2'])(
    '%s: a long customer name never moves or shrinks the invoice number and date',
    (key) => {
      const short = layoutModel(vatModel(key, 5))
      for (const repeat of [3, 6, 12]) {
        const name = 'บริษัท ดวงแก้ว จิวเวลรี่ เทรดดิ้ง จำกัด '.repeat(repeat).trim()
        const model = vatModel(key, 5, {
          customer: { name, address: LONG_ADDRESS, taxId: '0105551234567' }
        })
        const layout = layoutModel(model)
        for (const text of ['INV-2026-001234', '25/12/2026']) {
          const [before, after] = [short, layout].map((l) => l.cells.find((c) => c.text === text))
          expect(after.fitted).toBe(before.fitted)
        }
        expect(layout.overflow.every((c) => c.text === name)).toBe(true)
        expectClean(buildPrintModelA4DocDefinition(model, { generatedAt }))
      }
    }
  )

  it('keeps item columns when a row has only two cells, and never goes under 6pt', () => {
    const layout = layoutModel(
      buildBillPrintModel(buildInvoice(3), {
        ...PROD_BILL_LAYOUT,
        showItemNo: false,
        showStockNumber: false,
        showProductNumber: false,
        showPriceBeforeDiscount: false,
        showPriceIncludingVat: false,
        showGoldWeight: false,
        showStoneWeight: false,
        showDiamondWeight: false,
        showDiamondGrade: false,
        showQty: false,
        showUnitPrice: false
      })
    )
    expect(layout.cells.filter((c) => c.column)).toHaveLength(6)
    const crowded = layoutModel({
      pages: [
        [
          { x: 1, y: 1, text: 'X'.repeat(60), align: 'right', fontSize: 10 },
          { x: 1.2, y: 1, text: '1,000,000.00', align: 'right', fontSize: 10 }
        ]
      ]
    })
    for (const c of crowded.cells) expect(c.fitted).toBeGreaterThanOrEqual(6)
  })

  it('keeps right-aligned cells on their original right edge', () => {
    const layout = layoutModel(billModel(3))
    const amounts = layout.cells.filter((c) => c.right && c.anchor.toFixed(2) === '7.60')
    expect(new Set(amounts.map((c) => c.ax.toFixed(3))).size).toBe(1)
  })

  it('a long remark does not shrink the page and wraps below the content', () => {
    const short = layoutModel(billModel(30))
    const long = layoutModel(billModel(30, { customRemark: LONG_REMARK }))
    expect(long.scale).toBeCloseTo(short.scale, 5)
    expect(long.overflow).toHaveLength(1)
    expect(long.scale).toBeGreaterThanOrEqual(0.845)
    expect(long.scale).toBeLessThanOrEqual(1.3)
  })

  it('does not change the printed primitives and does not enlarge without item size metadata', () => {
    const model = billModel(3)
    const before = JSON.stringify(model)
    buildPrintModelA4DocDefinition(model, { generatedAt })
    expect(JSON.stringify(model)).toBe(before)
    expect(model.itemFontSize).toBe(7)
    const bare = { ...model, itemFontSize: undefined }
    expect(layoutModel(bare).boost).toBe(1)
    expectClean(buildPrintModelA4DocDefinition(bare, { generatedAt }))
  })

  it('has the note with timestamp and the preview watermark', () => {
    const def = buildPrintModelA4DocDefinition(billModel(30), { generatedAt })
    const notes = def.content.filter((c) => c.table?.body[0][0].text.startsWith('ฉบับตรวจ'))
    expect(notes).toHaveLength(2)
    expect(notes[0].table.body[0][0].text).toContain('14/11/2026 09:05')
    expect(def.pageSize).toBe('A4')
    expect(def.pageMargins).toBe(0)
    expect(def.watermark.text).toBe('ตัวอย่าง')
    expect(def.watermark.opacity).toBe(0.2)
  })

  it('collapses newlines and skips blank text', () => {
    const def = buildPrintModelA4DocDefinition(
      {
        pages: [
          [
            { x: 1, y: 1, text: 'a\nb\r\nc' },
            { x: 2, y: 2, text: '  ' }
          ]
        ]
      },
      { generatedAt }
    )
    expect(def.content.some((c) => c.text === 'a b c')).toBe(true)
    expect(def.content.filter((c) => c.absolutePosition)).toHaveLength(2)
  })

  it('handles a null or empty model with one blank page', () => {
    for (const model of [null, {}, { pages: [] }, { pages: [[]] }]) {
      const def = buildPrintModelA4DocDefinition(model, { generatedAt })
      expect(def.content.filter((c) => c.text === ' ')).toHaveLength(1)
      expect(JSON.stringify(def.content)).not.toContain('NaN')
    }
  })
})
