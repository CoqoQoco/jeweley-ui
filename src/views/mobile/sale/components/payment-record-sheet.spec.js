import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import PaymentRecordSheet from './payment-record-sheet.vue'

// Mock sweetAlerts — confirmSubmit เรียก cb ทันที (isConfirmed: true)
// หมายเหตุ: confirmThenSubmit (useConfirmSubmit.js) เป็น thin wrapper รอบ confirmSubmit ตรงๆ
// mock ที่ตัว confirmSubmit จึงครอบคลุมพฤติกรรมจริงของ confirmThenSubmit ไปด้วย (ไม่ต้อง mock ซ้ำ)
vi.mock('@/services/alert/sweetAlerts.js', () => {
  const confirmSubmit = vi.fn((msg, title, cb) => cb({ isConfirmed: true }))
  const warning = vi.fn()
  const success = vi.fn()
  const error = vi.fn()
  const info = vi.fn()
  const swAlert = { confirmSubmit, warning, success, error, info }
  return {
    default: swAlert,
    confirmSubmit,
    warning,
    success,
    error,
    info
  }
})

const mockFetchBankList = vi.fn().mockResolvedValue([{ code: 'KBANK', nameTh: 'กสิกรไทย' }])

vi.mock('@/stores/modules/api/master/master-bank-store.js', () => ({
  useMasterBankStore: vi.fn(() => ({
    fetchBankList: mockFetchBankList
  }))
}))

import { warning, confirmSubmit } from '@/services/alert/sweetAlerts.js'

function createWrapper(propsOverride = {}, tMock) {
  const pinia = createPinia()
  return shallowMount(PaymentRecordSheet, {
    global: {
      plugins: [pinia],
      mocks: {
        $t: tMock || ((key, params) => (params ? `${key}:${JSON.stringify(params)}` : key))
      },
      stubs: {
        FormFieldGeneric: true,
        InputTextGeneric: true,
        TextareaGeneric: true,
        ButtonGeneric: true,
        DropdownGeneric: true,
        CalendarGeneric: true,
        teleport: true
      }
    },
    props: {
      visible: true,
      invoiceNumber: 'INV-0001',
      outstandingAmount: 9800,
      currencyUnit: 'THB',
      ...propsOverride
    }
  })
}

describe('PaymentRecordSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchBankList.mockResolvedValue([{ code: 'KBANK', nameTh: 'กสิกรไทย' }])
  })

  it('a) เปิด sheet → จำนวนเงิน default = ยอดคงค้าง', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    expect(wrapper.vm.paymentData.amount).toBe('9800.00')
  })

  it('b) จำนวนเงิน <= 0 → warning warnAmountRequired ไม่ emit', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '0'
    wrapper.vm.onPaymentMethodChange(1)
    wrapper.vm.onSave()

    expect(warning).toHaveBeenCalledWith('view.mobile.sale.invoicePaymentSheetWarnAmountRequired')
    expect(wrapper.emitted('save-payment')).toBeFalsy()
  })

  it('c) ไม่เลือกวิธีชำระ → warning warnMethodRequired ไม่ emit', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '1000'
    wrapper.vm.onSave()

    expect(warning).toHaveBeenCalledWith('view.mobile.sale.invoicePaymentSheetWarnMethodRequired')
    expect(wrapper.emitted('save-payment')).toBeFalsy()
  })

  it('d) โอนเงิน (payment=2) ไม่มี BankCode → warning warnBankRequired ไม่ emit', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '1000'
    wrapper.vm.onPaymentMethodChange(2)
    wrapper.vm.onSave()

    expect(warning).toHaveBeenCalledWith('view.mobile.sale.invoicePaymentSheetWarnBankRequired')
    expect(wrapper.emitted('save-payment')).toBeFalsy()
  })

  it('e) เช็ค (payment=3) มี BankCode แต่ไม่มี BankBranch → warning warnBranchRequired ไม่ emit', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '1000'
    wrapper.vm.onPaymentMethodChange(3)
    wrapper.vm.$.proxy.paymentData.bankCode = 'KBANK'
    wrapper.vm.onSave()

    expect(warning).toHaveBeenCalledWith('view.mobile.sale.invoicePaymentSheetWarnBranchRequired')
    expect(wrapper.emitted('save-payment')).toBeFalsy()
  })

  it('f) เงินสด (payment=1) ถูกต้องครบ → emit save-payment พร้อม payload ที่ถูกต้อง', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '5000'
    wrapper.vm.onPaymentMethodChange(1)
    wrapper.vm.onSave()

    expect(warning).not.toHaveBeenCalled()
    expect(wrapper.emitted('save-payment')).toBeTruthy()

    const payload = wrapper.emitted('save-payment')[0][0]
    expect(payload.invoiceNumber).toBe('INV-0001')
    expect(payload.amount).toBe(5000)
    expect(payload.payment).toBe(1)
    // paymentName ต้องเป็น apiName (getPaymentApiName) ไม่ใช่ i18n key — เดิม assert ผิดเป็นหลักฐานของบั๊กภาษารั่วลง DB
    expect(payload.paymentName).toBe('เงินสด (Cash)')
    expect(payload.bankCode).toBe(null)
    expect(payload.bankBranch).toBe(null)
    expect(payload.referenceNumber).toBe(null)
    expect(payload.remark).toBe(null)
    expect(payload.receiptImage).toBe(null)
    expect(payload.paymentDate instanceof Date).toBe(true)
  })

  it('g) โอนเงินมีธนาคารครบ → emit save-payment พร้อม bankCode', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '5000'
    wrapper.vm.onPaymentMethodChange(2)
    wrapper.vm.$.proxy.paymentData.bankCode = 'KBANK'
    wrapper.vm.onSave()

    expect(wrapper.emitted('save-payment')).toBeTruthy()
    const payload = wrapper.emitted('save-payment')[0][0]
    expect(payload.bankCode).toBe('KBANK')
    // paymentName ต้องเป็น apiName (getPaymentApiName) ไม่ใช่ i18n key — เดิม assert ผิดเป็นหลักฐานของบั๊กภาษารั่วลง DB
    expect(payload.paymentName).toBe('โอนเงิน (Transfer)')
  })

  it('g1) เลือกโอน+ธนาคารแล้วเปลี่ยนเป็นเงินสด → bankCode ต้องถูกล้างเป็น null', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '5000'
    wrapper.vm.onPaymentMethodChange(2)
    wrapper.vm.$.proxy.paymentData.bankCode = 'KBANK'

    // เปลี่ยนใจเป็นเงินสด — bankCode ของวิธีเก่าต้องไม่ติดไปด้วย
    wrapper.vm.onPaymentMethodChange(1)
    wrapper.vm.onSave()

    expect(wrapper.vm.paymentData.bankCode).toBe(null)
    expect(wrapper.emitted('save-payment')).toBeTruthy()
    const payload = wrapper.emitted('save-payment')[0][0]
    expect(payload.payment).toBe(1)
    expect(payload.bankCode).toBe(null)
  })

  it('g2) เลือกเช็ค+ธนาคาร+สาขาแล้วเปลี่ยนเป็นโอน → bankBranch ต้องว่าง แต่ bankCode ต้องยังอยู่', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '5000'
    wrapper.vm.onPaymentMethodChange(3)
    wrapper.vm.$.proxy.paymentData.bankCode = 'KBANK'
    wrapper.vm.$.proxy.paymentData.bankBranch = 'สาขาสีลม'

    // เปลี่ยนเป็นโอน — สาขาใช้ได้เฉพาะเช็คเท่านั้นต้องถูกล้าง แต่ธนาคารวิธีโอนยังต้องใช้อยู่
    wrapper.vm.onPaymentMethodChange(2)
    wrapper.vm.onSave()

    expect(wrapper.vm.paymentData.bankBranch).toBe('')
    expect(wrapper.vm.paymentData.bankCode).toBe('KBANK')
    expect(wrapper.emitted('save-payment')).toBeTruthy()
    const payload = wrapper.emitted('save-payment')[0][0]
    expect(payload.payment).toBe(2)
    expect(payload.bankCode).toBe('KBANK')
    expect(payload.bankBranch).toBe(null)
  })

  it('h) จำนวนเงินเกินยอดคงค้าง → confirmThenSubmit ถูกเรียกด้วย title confirmOverpay แล้ว emit save-payment', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '20000'
    wrapper.vm.onPaymentMethodChange(1)
    wrapper.vm.onSave()

    expect(confirmSubmit).toHaveBeenCalledTimes(1)
    expect(confirmSubmit.mock.calls[0][1]).toBe('view.mobile.sale.invoicePaymentSheetConfirmOverpayTitle')
    expect(wrapper.emitted('save-payment')).toBeTruthy()
    expect(wrapper.emitted('save-payment')[0][0].amount).toBe(20000)
  })

  it('i) จำนวนเงินไม่เกินยอดคงค้าง → ไม่เรียก confirmThenSubmit', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.$.proxy.paymentData.amount = '5000'
    wrapper.vm.onPaymentMethodChange(1)
    wrapper.vm.onSave()

    expect(confirmSubmit).not.toHaveBeenCalled()
    expect(wrapper.emitted('save-payment')).toBeTruthy()
  })

  it('j) ปิดแล้วเปิดใหม่ (visible false → true) → ฟอร์มถูก reset', async () => {
    const wrapper = createWrapper({ visible: false })
    await flushPromises()

    await wrapper.setProps({ visible: true })
    await flushPromises()

    expect(wrapper.vm.paymentData.amount).toBe('9800.00')
    expect(wrapper.vm.paymentData.payment).toBe(null)
    expect(wrapper.vm.paymentData.bankCode).toBe(null)
  })

  it('k) onClose → emit close', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    wrapper.vm.onClose()

    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('l) รหัส 5 (เครดิต) ต้องไม่อยู่ใน paymentMethodOptions และรหัส 3 (เช็ค) ต้องอยู่ (recordableAsReceipt filter)', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    const codes = wrapper.vm.paymentMethodOptions.map((m) => m.code)
    expect(codes).not.toContain(5)
    expect(codes).toContain(3)
  })

  describe('m) paymentName integrity — ต้องเท่ากับ apiName เสมอ ไม่ว่าภาษา UI จะเป็นอะไร', () => {
    const runWith = (tMock) => {
      const wrapper = createWrapper({}, tMock)
      wrapper.vm.$.proxy.paymentData.amount = '5000'
      wrapper.vm.onPaymentMethodChange(1)
      wrapper.vm.onSave()
      return wrapper.emitted('save-payment')[0][0].paymentName
    }

    it('paymentName เท่ากันทั้ง TH mock และ EN mock และเท่ากับ apiName', () => {
      const thResult = runWith((key) => `TH:${key}`)
      const enResult = runWith((key) => `EN:${key}`)

      expect(thResult).toBe('เงินสด (Cash)')
      expect(enResult).toBe('เงินสด (Cash)')
      expect(thResult).toBe(enResult)
      expect(thResult.startsWith('view.')).toBe(false)
    })
  })

  describe('กติกาการรับเกินยอดคงค้าง (ยอดใบจาก DB)', () => {
    const save = async (props, amount, remark = '') => {
      const wrapper = createWrapper(props)
      await flushPromises()
      wrapper.vm.$.proxy.paymentData.amount = amount
      wrapper.vm.$.proxy.paymentData.remark = remark
      wrapper.vm.onPaymentMethodChange(1)
      wrapper.vm.onSave()
      return wrapper
    }
    const enforced = { grandTotal: 10000, receivedAmount: 200, outstandingAmount: 9800 }

    it('รับเกินไม่มีหมายเหตุ → error ใต้ช่อง ไม่มี popup ไม่ emit · กรอกแล้ว error หาย', async () => {
      const wrapper = await save(enforced, '9800.01')

      expect(wrapper.vm.remarkRequired).toBe(true)
      expect(wrapper.vm.remarkError).toBe('view.mobile.sale.invoicePaymentSheetWarnOverpayRemarkRequired')
      expect(warning).not.toHaveBeenCalled()
      expect(wrapper.emitted('save-payment')).toBeFalsy()

      wrapper.vm.$.proxy.paymentData.remark = 'ปัดขึ้น'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.remarkError).toBe('')
    })

    it('เกิน 110% → warning ไม่ emit', async () => {
      const wrapper = await save(enforced, '10800.01', 'ปัดขึ้น')

      expect(warning.mock.calls[0][0]).toContain('invoicePaymentSheetWarnOverpayLimit')
      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })

    it('110% พอดี + หมายเหตุ → emit allowOverpay true', async () => {
      const wrapper = await save(enforced, '10800', 'ปัดขึ้น')

      expect(confirmSubmit).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ amount: 10800, allowOverpay: true })
    })

    it('งวดสุดท้ายพอดียอดที่มีสตางค์ (เศษทศนิยมลอย) ไม่ถือว่าเกิน', async () => {
      // 1000.3 - (1000 + 0.1) = 0.19999999999993
      const wrapper = await save(
        { grandTotal: 1000.3, receivedAmount: 1000.1, outstandingAmount: 1000.3 - 1000.1 },
        '0.20'
      )

      expect(warning).not.toHaveBeenCalled()
      expect(confirmSubmit).not.toHaveBeenCalled()
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ amount: 0.2, allowOverpay: false })
    })

    it('grandTotal null + ยอดค้างมีเศษลอย → พอดียอดไม่ถามยืนยัน และรับเกินไม่บังคับหมายเหตุ', async () => {
      const exact = await save({ outstandingAmount: 1000.3 - 1000.1 }, '0.20')
      expect(confirmSubmit).not.toHaveBeenCalled()
      expect(exact.emitted('save-payment')).toBeTruthy()

      const over = await save({ outstandingAmount: 100 }, '500')
      expect(warning).not.toHaveBeenCalled()
      expect(confirmSubmit).toHaveBeenCalledTimes(1)
      expect(over.emitted('save-payment')[0][0].allowOverpay).toBe(false)
    })
  })

  describe('keepForm / saving', () => {
    it('keepForm=true เปิดใหม่ไม่ล้างจำนวนเงินและวันที่', async () => {
      const wrapper = createWrapper()
      await flushPromises()
      const date = new Date('2026-01-02T00:00:00')
      wrapper.vm.$.proxy.paymentData.amount = '123'
      wrapper.vm.$.proxy.paymentData.paymentDate = date

      await wrapper.setProps({ visible: false, keepForm: true })
      await wrapper.setProps({ visible: true })

      expect(wrapper.vm.paymentData.amount).toBe('123')
      expect(wrapper.vm.paymentData.paymentDate).toEqual(date)
    })

    it('saving=true → ไม่ emit ซ้ำ', async () => {
      const wrapper = createWrapper({ saving: true })
      await flushPromises()
      wrapper.vm.$.proxy.paymentData.amount = '100'
      wrapper.vm.onPaymentMethodChange(1)
      wrapper.vm.onSave()

      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })
  })

  describe('contract ของการส่งซ้ำด้วย key เดิม', () => {
    it('ปัด Amount 2 ตำแหน่ง และกดส่งซ้ำได้ InvoiceNumber/Amount/Payment/PaymentDate ค่าเดิมเป๊ะ', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 0, 2, 23, 59, 59, 900))
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.$.proxy.paymentData.amount = '100.005'
      wrapper.vm.onPaymentMethodChange(1)

      wrapper.vm.onSave()
      vi.setSystemTime(new Date(2026, 0, 3, 10, 0, 0))
      await wrapper.setProps({ visible: false, keepForm: true })
      await wrapper.setProps({ visible: true })
      wrapper.vm.onSave()
      vi.useRealTimers()

      const [[first], [second]] = wrapper.emitted('save-payment')
      expect(first.amount).toBe(100.01)
      expect(second.amount).toBe(first.amount)
      expect(second.invoiceNumber).toBe(first.invoiceNumber)
      expect(second.payment).toBe(first.payment)
      expect(second.paymentDate.getTime()).toBe(first.paymentDate.getTime())
    })
  })

  describe('สลิป / บันทึกและเพิ่มอีกประเภท', () => {
    async function filled(props) {
      const wrapper = createWrapper(props)
      await flushPromises()
      wrapper.vm.onPaymentMethodChange(1)
      return wrapper
    }

    it('กำลังบีบรูป → ไม่ emit', async () => {
      const wrapper = await filled()
      wrapper.vm.$.proxy.compressingSlip = true

      wrapper.vm.onSave()

      expect(confirmSubmit).not.toHaveBeenCalled()
      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })

    it('รูปใช้ไม่ได้ + ยกเลิก → ไม่ emit · ยืนยัน → emit โดยไม่มีสลิป', async () => {
      confirmSubmit.mockImplementationOnce(() => {})
      const wrapper = await filled()
      wrapper.vm.$.proxy.slipFailed = true

      wrapper.vm.onSave()
      expect(confirmSubmit.mock.calls[0][1]).toBe('view.mobile.sale.invoicePaymentSheetSlipUnusableTitle')
      expect(wrapper.emitted('save-payment')).toBeFalsy()
      expect(wrapper.vm.slipFailed).toBe(true)

      wrapper.vm.onSave(true)
      expect(wrapper.emitted('save-payment')).toHaveLength(1)
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ receiptImage: null, addAnother: true })
    })

    it('รับเกิน: ถามเรื่องสลิปก่อน แล้วถามรับเกินต่อ emit ครั้งเดียว', async () => {
      const wrapper = await filled({ grandTotal: 10000, receivedAmount: 200 })
      wrapper.vm.$.proxy.paymentData.amount = '10800'
      wrapper.vm.$.proxy.paymentData.remark = 'ปัดขึ้น'
      wrapper.vm.$.proxy.slipFailed = true

      wrapper.vm.onSave()

      expect(confirmSubmit.mock.calls.map((call) => call[1])).toEqual([
        'view.mobile.sale.invoicePaymentSheetSlipUnusableTitle',
        'view.mobile.sale.invoicePaymentSheetConfirmOverpayTitle'
      ])
      expect(wrapper.emitted('save-payment')).toHaveLength(1)
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ allowOverpay: true, receiptImage: null })
    })

    it('onSave(true) ส่ง addAnother พร้อม Alipay ไม่ต้องเลือกธนาคาร', async () => {
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.onPaymentMethodChange(6)

      wrapper.vm.onSave(true)

      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({
        payment: 6,
        paymentName: 'อาลีเพย์ (Alipay)',
        addAnother: true,
        bankCode: null
      })
    })

    it('startNextPayment: ล้างฟอร์ม เติมยอดคงเหลือใหม่ · ครบยอดคืน false', async () => {
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.onPaymentMethodChange(1)

      await wrapper.setProps({ outstandingAmount: 600, payments: [{ payment: 1, amount: 400 }] })
      expect(wrapper.vm.startNextPayment({ payment: 1, amount: 400 })).toBe(true)

      expect(wrapper.vm.paymentData).toMatchObject({ amount: '600.00', payment: null })
      expect(wrapper.vm.receivedRows).toHaveLength(1)

      await wrapper.setProps({ outstandingAmount: 0 })
      expect(wrapper.vm.startNextPayment({ payment: 1, amount: 600 })).toBe(false)
    })
  })
})
