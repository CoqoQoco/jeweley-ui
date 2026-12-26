import { describe, it, expect, vi, beforeEach } from 'vitest'

const download = vi.fn()
const open = vi.fn()
const createPdf = vi.fn(() => ({ download, open, getBlob: (cb) => cb(new Blob()) }))

vi.mock('@/services/utils/pdf-make', () => ({ initPdfMake: () => ({ createPdf }) }))
vi.mock('@/config/company-info.js', () => ({
  COMPANY_INFO: {},
  COMPANY_TAX_ID: '',
  COMPANY_BANK: {},
  loadCompanyInfo: vi.fn().mockResolvedValue({ info: {} })
}))

import { InvoicePdfBuilder } from './invoice-pdf-builder.js'
import { invoicePdfService } from './invoice-pdf-integration.js'
import { InvoiceSummaryPdfBuilder } from '../invoice-summary/invoice-summary-builder.js'
import { PREVIEW_WATERMARK_TEXT, INVOICE_WATERMARK_OPACITY, createPreviewWatermark } from '@/services/helper/pdf/shared/pdf-watermark.js'

const lastDefinition = () => createPdf.mock.calls.at(-1)[0]

describe.each([
  ['standard', InvoicePdfBuilder],
  ['summary', InvoiceSummaryPdfBuilder]
])('ลายน้ำตัวอย่าง - ใบแจ้งหนี้ %s', (label, Builder) => {
  let builder

  beforeEach(() => {
    createPdf.mockClear()
    URL.createObjectURL = vi.fn(() => 'blob:x')
    vi.spyOn(Builder.prototype, 'preparePDF').mockResolvedValue()
    vi.spyOn(Builder.prototype, 'getDocDefinition').mockImplementation(() => ({ content: [] }))
    builder = new Builder([], { name: 'c' }, '2026-01-01', {}, 'THB', 1, 'INV-1')
  })

  it('ตัวอย่าง (getPreviewUrl) มีลายน้ำ', async () => {
    await builder.getPreviewUrl()
    expect(lastDefinition().watermark.text).toBe(PREVIEW_WATERMARK_TEXT)
    expect(lastDefinition().watermark.opacity).toBe(INVOICE_WATERMARK_OPACITY)
  })

  it('ดาวน์โหลดและเปิดปกติไม่มีลายน้ำ', async () => {
    await builder.downloadPDF()
    expect(lastDefinition().watermark).toBeUndefined()
    await builder.openPDF()
    expect(lastDefinition().watermark).toBeUndefined()
  })

  it('openPDF({ preview: true }) มีลายน้ำ', async () => {
    await builder.openPDF({ preview: true })
    expect(lastDefinition().watermark.text).toBe(PREVIEW_WATERMARK_TEXT)
  })
})

describe('invoicePdfService option watermark', () => {
  const data = { saleOrder: {}, items: [{ qty: 1 }], customer: { name: 'c' } }

  beforeEach(() => {
    createPdf.mockClear()
    open.mockClear()
    download.mockClear()
    vi.spyOn(InvoicePdfBuilder.prototype, 'preparePDF').mockResolvedValue()
    vi.spyOn(InvoicePdfBuilder.prototype, 'getDocDefinition').mockImplementation(() => ({ content: [] }))
  })

  it('เปิดเวอร์ชันแบบ watermark: เปิดแท็บใหม่มีลายน้ำ ไม่ดาวน์โหลด', async () => {
    await invoicePdfService.generateInvoicePDF(data, { download: false, open: true, watermark: true })
    expect(open).toHaveBeenCalledTimes(1)
    expect(download).not.toHaveBeenCalled()
    expect(lastDefinition().watermark.text).toBe(PREVIEW_WATERMARK_TEXT)
  })

  it('ดาวน์โหลดปกติไม่มีลายน้ำ', async () => {
    await invoicePdfService.generateInvoicePDF(data, { download: true })
    expect(download).toHaveBeenCalledTimes(1)
    expect(lastDefinition().watermark).toBeUndefined()
  })
})

describe('createPreviewWatermark', () => {
  it('ค่า default คง 0.45 สำหรับใบรับรอง/ใบรับประกัน', () => {
    expect(createPreviewWatermark().opacity).toBe(0.45)
  })
})
