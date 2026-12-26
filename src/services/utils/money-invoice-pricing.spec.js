import { describe, it, expect } from 'vitest'
import { computeInvoicePricing, computeInvoiceTotals, defaultInvoicePriceOptions } from './money.js'

const ITEMS = [7500, 7500, 8300].map((appraisalPrice) => ({ appraisalPrice, discountPercent: 0, qty: 1 }))
const INCL = { vatIncluded: true, vatPercent: 0, currencyRate: 1, currencyUnit: 'THB' }

const run = (header, options) => computeInvoicePricing(ITEMS, header, options)

describe('defaultInvoicePriceOptions', () => {
  it('ใบ vatIncluded / header vat 7 / ไม่มี VAT', () => {
    expect(defaultInvoicePriceOptions(INCL)).toEqual({ unitPriceMode: 'subVat', unitVatPercent: 7, showVat: true, summaryVatPercent: 7 })
    expect(defaultInvoicePriceOptions({ vatPercent: 10 })).toMatchObject({ unitPriceMode: 'tag', showVat: true, summaryVatPercent: 10 })
    expect(defaultInvoicePriceOptions({ vatPercent: 0 })).toMatchObject({ unitPriceMode: 'tag', showVat: false, summaryVatPercent: 7 })
  })
})

describe('computeInvoicePricing', () => {
  it.each([
    ['vatIncluded', { ...INCL, specialDiscount: 100, freight: 50 }],
    ['header vat 7', { vatPercent: 7, currencyRate: 1, currencyUnit: 'THB', specialDiscount: 100, specialAddition: 20, freight: 50 }],
    ['USD + special/freight', { vatPercent: 0, currencyRate: 32.5, currencyUnit: 'US$', specialDiscount: 12.3, specialAddition: 4, freight: 9.9 }]
  ])('%s: ส่ง default ชัดเจน = ไม่ส่ง = สูตรเดิมของใบ', (_, header) => {
    const none = run(header)
    const explicit = run(header, defaultInvoicePriceOptions(header))
    expect(explicit.totals).toStrictEqual(none.totals)
    expect(ITEMS.map(explicit.unit)).toStrictEqual(ITEMS.map(none.unit))
    expect(ITEMS.map(explicit.row)).toStrictEqual(ITEMS.map(none.row))
    const legacy = computeInvoiceTotals(ITEMS, header)
    expect(none.totals.grandTotalRaw).toBe(legacy.grandTotalRaw)
    expect(none.totals.subTotal).toBe(legacy.subTotal)
  })

  it('default ของใบ vatIncluded: 7009.35/7009.35/7757.01 รวม 23300.01', () => {
    const p = run(INCL)
    expect(ITEMS.map(p.unit)).toEqual([7009.35, 7009.35, 7757.01])
    expect(p.totals).toMatchObject({ subTotal: 21775.71, vatAmount: 1524.3, grandTotalRounded: 23300.01 })
  })

  it('tag ไม่มี VAT = 23300 และ tag + 7% = 24931', () => {
    expect(run(INCL, { unitPriceMode: 'tag', showVat: false }).totals).toMatchObject({ vatAmount: 0, vatPercent: 0, grandTotalRounded: 23300 })
    expect(run(INCL, { unitPriceMode: 'tag', showVat: true, summaryVatPercent: 7 }).totals.grandTotalRounded).toBe(24931)
  })

  it('subVat ใบ vatIncluded: ปิด VAT และเปลี่ยน % สรุป, % ต่อหน่วยล็อก 7', () => {
    expect(run(INCL, { unitPriceMode: 'subVat', showVat: false }).totals).toMatchObject({ vatAmount: 0, grandTotalRounded: 21775.71 })
    const p = run(INCL, { unitPriceMode: 'subVat', unitVatPercent: 20, showVat: true, summaryVatPercent: 10 })
    expect(p.options.unitVatPercent).toBe(7)
    expect(p.totals).toMatchObject({ vatPercent: 10, vatAmount: 2177.57, grandTotalRounded: 23953.28 })
  })

  it('subVat / addVat ต้องหาร currencyRate และแปลง special/freight', () => {
    const header = { vatPercent: 0, currencyRate: 32, currencyUnit: 'US$', specialDiscount: 10, freight: 20 }
    const item = [{ appraisalPrice: 3424, discountPercent: 0, qty: 2 }]
    const sub = computeInvoicePricing(item, header, { unitPriceMode: 'subVat', unitVatPercent: 7, showVat: false })
    expect(sub.unit(item[0])).toBe(100)
    expect(sub.totals).toMatchObject({ subTotal: 200, specialDiscount: 9.35, freight: 18.69, grandTotalRounded: 209.34 })
    const add = computeInvoicePricing(item, header, { unitPriceMode: 'addVat', unitVatPercent: 7, showVat: false })
    expect(add.unit(item[0])).toBe(114.49)
    expect(add.totals).toMatchObject({ specialDiscount: 10.7, freight: 21.4, grandTotalRounded: 239.68 })
  })

  it('% ว่าง/ไม่ใช่เลข/ติดลบ ใช้ค่าตั้งต้น ส่วน 0 ใช้ได้', () => {
    for (const bad of ['', 'abc', -5, null]) {
      const p = run(INCL, { unitPriceMode: 'addVat', unitVatPercent: bad, showVat: true, summaryVatPercent: bad })
      expect(p.options).toMatchObject({ unitVatPercent: 7, summaryVatPercent: 7 })
    }
    const zero = run(INCL, { unitPriceMode: 'addVat', unitVatPercent: '0', showVat: true, summaryVatPercent: 0 })
    expect(zero.totals).toMatchObject({ subTotal: 23300, vatAmount: 0, grandTotalRounded: 23300 })
  })
})
