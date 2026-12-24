import { describe, it, expect } from 'vitest'
import th from './view/sale/th.js'
import en from './view/sale/en.js'

// เลือกวิธีชำระตอนออกใบแจ้งหนี้ไม่ได้บันทึกรับเงิน ข้อความใต้ช่องต้องไม่บอกว่าจ่ายแล้ว
describe.each([
  ['th', th, /ทันที|เต็มจำนวน|จ่ายครบ/],
  ['en', en, /immediately|fully|in full|collected/i]
])('paymentCollectWarning (%s)', (_, lang, claimsPaid) => {
  const text = lang.saleOrder.paymentCollectWarning

  it('does not claim the customer has paid', () => {
    expect(text).not.toMatch(claimsPaid)
  })

  it('points to the record payment button and takes no parameters', () => {
    expect(text).toContain(`"${lang.invoiceDetail.recordPayment}"`)
    expect(text).not.toContain('{')
  })
})
