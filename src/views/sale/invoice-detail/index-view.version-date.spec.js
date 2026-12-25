import { describe, it, expect, vi, beforeEach } from 'vitest'

const createPdf = vi.fn(() => ({ open: vi.fn(), download: vi.fn() }))

vi.mock('@/services/utils/pdf-make', () => ({ initPdfMake: () => ({ createPdf }) }))
vi.mock('@/config/company-info.js', async (importOriginal) => ({
  ...(await importOriginal()),
  loadCompanyInfo: vi.fn().mockResolvedValue({ info: {} })
}))

import InvoiceDetailView from './index-view.vue'
import { InvoicePdfBuilder } from '@/services/helper/pdf/invoice/invoice-pdf-builder.js'

describe('invoice-detail PDF เวอร์ชัน - วันที่บนใบ', () => {
  beforeEach(() => {
    createPdf.mockClear()
    vi.spyOn(InvoicePdfBuilder.prototype, 'preparePDF').mockResolvedValue()
  })

  it.each([
    ['2026-09-25T05:00:00Z', 'September 25, 2026'],
    ['2026-09-10T05:00:00Z', 'September 10, 2026']
  ])('createDate %s พิมพ์เป็น %s', async (createDate, expected) => {
    const ctx = {
      $t: (k) => k,
      invoiceData: { invoiceNumber: 'INV-1', soNumber: 'SO-1', customerName: 'c', createDate },
      sellerName: ''
    }
    await InvoiceDetailView.methods.generateVersionPDF.call(ctx, {
      versionNumber: 1,
      items: [{ qty: 1, appraisalPrice: 100 }]
    })
    const definition = JSON.stringify(createPdf.mock.calls[0][0])
    expect(definition).toContain(expected)
    expect(definition).not.toContain('Invalid Date')
  })
})
