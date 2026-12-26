import { describe, it, expect, vi } from 'vitest'
import { InvoicePdfBuilder } from './invoice-pdf-builder.js'
import { InvoiceSummaryPdfBuilder } from '../invoice-summary/invoice-summary-builder.js'
import { InvoicePdfIntegration } from './invoice-pdf-integration.js'
import { InvoiceSummaryPdfIntegration } from '../invoice-summary/invoice-summary-integration.js'
import { groupInvoiceLinesForPrint } from '@/services/utils/invoice-line-merge.js'

vi.mock('@/config/company-info.js', () => ({
  COMPANY_INFO: { name: 'Test Co', address: '', phone: '', fax: '', email: '' },
  COMPANY_TAX_ID: '',
  COMPANY_BANK: null,
  loadCompanyInfo: vi.fn().mockResolvedValue({ info: {} })
}))

const ITEMS = [7500, 7500, 8300].map((appraisalPrice) => ({ appraisalPrice, discountPercent: 0, qty: 1 }))
const SALE = { vatIncluded: true, amountPaid: 23300.01 }
const TAG = { unitPriceMode: 'tag', unitVatPercent: 7, showVat: false, summaryVatPercent: 7 }
const TAG_VAT = { ...TAG, showVat: true }

const make = (Builder, extra = {}, items = ITEMS) =>
  new Builder(items, { name: 'C' }, '2026-12-26', { ...SALE, ...extra }, 'THB', 1, 'INV-1', 10)

describe.each([
  ['standard', InvoicePdfBuilder],
  ['summary', InvoiceSummaryPdfBuilder]
])('%s: a4PriceOptions', (_, Builder) => {
  it('ไม่ส่ง = default ของใบ', () => {
    const b = make(Builder)
    expect([b.subtotal, b.vatAmount, b.grandTotalRounded, b.vatPercent]).toEqual([21775.71, 1524.3, 23300.01, 7])
  })

  it('โหมดราคาป้าย: ยอดบนใบ 23300 แต่ยอดคงเหลือยึดยอดในระบบ = 0', () => {
    const b = make(Builder, { a4PriceOptions: TAG })
    expect([b.grandTotalRounded, b.vatPercent]).toEqual([23300, 0])
    expect(b.netPayable).toBe(0)
    expect(make(Builder, { a4PriceOptions: TAG_VAT }).grandTotalRounded).toBe(24931)
  })
})

describe('summary status band', () => {
  it('This Invoice ยึดยอดในระบบ', () => {
    expect(make(InvoiceSummaryPdfBuilder, { a4PriceOptions: TAG_VAT }).thisInvoice).toBe(23300.01)
  })
})

describe('summary ใบมีมัดจำ + จ่ายบางส่วน', () => {
  it('ราคาป้าย: คงเหลือคิดจากยอดในระบบ หักมัดจำและยอดจ่าย', () => {
    const b = make(InvoiceSummaryPdfBuilder, { deposit: 5000, amountPaid: 3000.01, a4PriceOptions: TAG })
    expect([b.grandTotalRounded, b.thisInvoice]).toEqual([23300, 23300.01])
    expect(b.amountPaid).toBeCloseTo(8000.01, 2)
    expect(b.netPayable).toBeCloseTo(15300, 2)
  })
})

describe('summary ใบที่ยังไม่จ่าย: ทุกยอดเท่ายอดที่พิมพ์', () => {
  it.each([
    ['ราคาป้าย', TAG, 23300],
    ['ราคาป้าย + 7%', TAG_VAT, 24931]
  ])('%s', (_, a4PriceOptions, total) => {
    const b = make(InvoiceSummaryPdfBuilder, { amountPaid: 0, a4PriceOptions })
    expect([b.grandTotalRounded, b.thisInvoice, b.netPayable]).toEqual([total, total, total])
  })
})

describe('mergeSilverLines', () => {
  const silver = [1, 2, 3].map((n) => ({
    appraisalPrice: 1234.55,
    discountPercent: 0,
    qty: n,
    productNumber: `R1-${n}`,
    mold: 'M1',
    materials: [{ type: 'Silver', typeName: 'Silver', weight: 1 }]
  }))

  it.each([
    null,
    TAG,
    TAG_VAT,
    { unitPriceMode: 'subVat', showVat: false },
    { unitPriceMode: 'addVat', unitVatPercent: 7, showVat: true, summaryVatPercent: 7 }
  ])('ยอดเท่ากันก่อน/หลังรวมแถว (%o)', (a4PriceOptions) => {
    const merged = groupInvoiceLinesForPrint(silver)
    expect(merged).toHaveLength(1)
    const before = make(InvoicePdfBuilder, { a4PriceOptions }, silver)
    const after = make(InvoicePdfBuilder, { a4PriceOptions }, merged)
    expect(after.grandTotalRounded).toBe(before.grandTotalRounded)
    expect(after.netPayable).toBe(before.netPayable)
  })
})

describe('integration ส่ง a4PriceOptions ถึง builder', () => {
  it.each([
    ['standard', InvoicePdfIntegration, 'generateInvoicePDF', InvoicePdfBuilder],
    ['summary', InvoiceSummaryPdfIntegration, 'generateInvoiceSummaryPDF', InvoiceSummaryPdfBuilder]
  ])('%s', async (_, Integration, method, Builder) => {
    const spy = vi.spyOn(Builder.prototype, 'getPreviewUrl').mockResolvedValue('blob:x')
    const service = new Integration()
    await service[method](
      { saleOrder: SALE, items: ITEMS, customer: { name: 'C' }, currency: { unit: 'THB', rate: 1 } },
      { preview: true, a4PriceOptions: TAG }
    )
    expect(service.pdfBuilder.grandTotalRounded).toBe(23300)
    spy.mockRestore()
  })
})
