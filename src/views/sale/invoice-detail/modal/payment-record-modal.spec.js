import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import PaymentRecordModal from './payment-record-modal.vue'

vi.mock('@/services/alert/sweetAlerts.js', () => {
  const warning = vi.fn()
  const success = vi.fn()
  const confirmSubmit = vi.fn((msg, title, cb) => cb({ isConfirmed: true }))
  const swAlert = { warning, success, confirmSubmit }
  return { default: swAlert, warning, success, confirmSubmit }
})

import { confirmSubmit, warning } from '@/services/alert/sweetAlerts.js'

const mockFetchBankList = vi.fn().mockResolvedValue([{ code: 'KBANK', nameTh: 'กสิกรไทย' }])
vi.mock('@/stores/modules/api/master/master-bank-store.js', () => ({
  useMasterBankStore: vi.fn(() => ({ fetchBankList: mockFetchBankList }))
}))

vi.mock('@/components/modal/modal-view.vue', () => ({
  default: {
    name: 'ModalView',
    template: '<div><slot name="content" /></div>',
    props: ['showModal', 'width'],
    emits: ['closeModal']
  }
}))

function createWrapper(tMock, propsOverride) {
  const pinia = createPinia()
  return shallowMount(PaymentRecordModal, {
    global: {
      plugins: [pinia],
      mocks: {
        $t: tMock || ((key, params) => (params ? `${key}:${JSON.stringify(params)}` : key))
      }
    },
    props: {
      isShowModal: true,
      invoiceData: { invoiceNumber: 'INV-0001', grandTotal: 1000, currencyUnit: 'THB' },
      paidAmount: 0,
      ...propsOverride
    }
  })
}

describe('PaymentRecordModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchBankList.mockResolvedValue([{ code: 'KBANK', nameTh: 'กสิกรไทย' }])
  })

  it('รหัส 5 (เครดิต) ต้องไม่อยู่ใน paymentMethods และรหัส 3 (เช็ค) ต้องอยู่ (recordableAsReceipt filter)', async () => {
    const wrapper = createWrapper()
    await flushPromises()

    const ids = wrapper.vm.paymentMethods.map((m) => m.id)
    expect(ids).not.toContain(5)
    expect(ids).toContain(3)
  })

  describe('paymentName integrity (ป้องกันบั๊กภาษารั่วลง DB)', () => {
    const runWith = async (tMock) => {
      const wrapper = createWrapper(tMock)
      await flushPromises()

      wrapper.vm.paymentData.amount = 500
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()

      await wrapper.vm.onSavePayment()

      return wrapper.emitted('save-payment')[0][0].paymentName
    }

    it('paymentName เท่ากันทั้ง TH mock และ EN mock และเท่ากับ apiName', async () => {
      const thResult = await runWith((key) => `TH:${key}`)
      const enResult = await runWith((key) => `EN:${key}`)

      expect(thResult).toBe('เงินสด (Cash)')
      expect(enResult).toBe('เงินสด (Cash)')
      expect(thResult).toBe(enResult)
      expect(thResult.startsWith('view.')).toBe(false)
    })
  })

  describe('ยืนยันก่อนบันทึกเมื่อยอดเงินเกินยอดคงค้าง', () => {
    it('จำนวนเงินเกินยอดคงค้าง → confirmThenSubmit ถูกเรียกด้วย title confirmOverpayTitle แล้ว emit save-payment', async () => {
      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()

      wrapper.vm.paymentData.amount = 1500
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()

      await wrapper.vm.onSavePayment()

      expect(confirmSubmit).toHaveBeenCalledTimes(1)
      expect(confirmSubmit.mock.calls[0][1]).toBe('view.sale.invoiceDetail.confirmOverpayTitle')
      expect(wrapper.emitted('save-payment')).toBeTruthy()
      expect(wrapper.emitted('save-payment')[0][0].amount).toBe(1500)
    })

    it('กดยกเลิกในกล่องยืนยัน → ไม่ emit save-payment', async () => {
      confirmSubmit.mockImplementationOnce(() => {})

      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()

      wrapper.vm.paymentData.amount = 1500
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()

      await wrapper.vm.onSavePayment()

      expect(confirmSubmit).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })

    it('จำนวนเงินไม่เกินยอดคงค้าง → ไม่เรียก confirmThenSubmit', async () => {
      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()

      wrapper.vm.paymentData.amount = 500
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()

      await wrapper.vm.onSavePayment()

      expect(confirmSubmit).not.toHaveBeenCalled()
      expect(wrapper.emitted('save-payment')).toBeTruthy()
    })
  })

  describe('กติกาการรับเกินยอดคงค้าง (ยอดใบจาก DB)', () => {
    const invoice = (extra) => ({
      invoiceData: { invoiceNumber: 'INV-0001', currencyUnit: 'THB', grandTotalRounded: 1000, ...extra }
    })

    async function save(props, amount, remark = '') {
      const wrapper = createWrapper(null, props)
      await flushPromises()
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()
      wrapper.vm.paymentData.amount = amount
      wrapper.vm.paymentData.remark = remark
      await wrapper.vm.onSavePayment()
      return wrapper
    }

    it('รับเกินไม่มีหมายเหตุ → error ใต้ช่อง ไม่มี popup ไม่ emit · กรอกแล้ว error หาย', async () => {
      const wrapper = await save(invoice(), 1050, '   ')

      expect(wrapper.vm.remarkRequired).toBe(true)
      expect(wrapper.vm.remarkError).toBe('view.sale.invoiceDetail.validation.overpayRemarkRequired')
      expect(warning).not.toHaveBeenCalled()
      expect(confirmSubmit).not.toHaveBeenCalled()
      expect(wrapper.emitted('save-payment')).toBeFalsy()

      wrapper.vm.paymentData.remark = 'ปัดขึ้น'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.remarkError).toBe('')
    })

    it('ก่อนกดบันทึกไม่แสดง error · ไม่เกินยอดหรือยอด DB เป็น null ไม่บังคับ', async () => {
      const wrapper = createWrapper(null, invoice())
      await flushPromises()
      wrapper.vm.paymentData.amount = 1050
      expect(wrapper.vm.remarkRequired).toBe(true)
      expect(wrapper.vm.remarkError).toBe('')
      wrapper.vm.paymentData.amount = 1000
      expect(wrapper.vm.remarkRequired).toBe(false)

      await wrapper.setProps(invoice({ grandTotalRounded: null }))
      wrapper.vm.paymentData.amount = 5000
      expect(wrapper.vm.remarkRequired).toBe(false)
    })

    it('ข้อความยืนยันรับเกินไม่แสดงยอดค้างติดลบ', async () => {
      await save({ ...invoice({ grandTotalRounded: null }), grandTotalRounded: 1000, paidAmount: 1200 }, 50)

      expect(confirmSubmit.mock.calls[0][0]).toContain('"outstanding":"0.00"')
    })

    it('รวมรับ (มัดจำ+รับแล้ว+ครั้งนี้) เกิน 110% → warning ไม่ให้ส่ง', async () => {
      const wrapper = await save({ ...invoice({ deposit: 200 }), paidAmount: 300 }, 600.01, 'ปัดขึ้น')

      expect(warning.mock.calls[0][0]).toContain('overpayLimitExceeded')
      expect(warning.mock.calls[0][0]).toContain('"max":"600.00"')
      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })

    it('เท่ากับ 110% พอดี + มีหมายเหตุ → ยืนยันแล้ว emit allowOverpay true', async () => {
      const wrapper = await save({ ...invoice({ deposit: 200 }), paidAmount: 300 }, '600', 'ปัดขึ้น')

      expect(confirmSubmit).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ amount: 600, allowOverpay: true })
    })

    it('งวดสุดท้ายพอดียอดที่มีสตางค์ ไม่ถือว่าเกิน', async () => {
      const wrapper = await save({ ...invoice({ grandTotalRounded: 1000.3, deposit: 0.1 }), paidAmount: 1000 }, '0.2')

      expect(warning).not.toHaveBeenCalled()
      expect(confirmSubmit).not.toHaveBeenCalled()
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ amount: 0.2, allowOverpay: false })
    })

    it('ใช้ยอดจาก DB ไม่ใช่ยอดที่คำนวณสด', async () => {
      const wrapper = await save({ ...invoice(), grandTotalRounded: 2000 }, 1050)

      expect(wrapper.vm.remainingAmount).toBe(1000)
      expect(wrapper.vm.remarkError).toBeTruthy()
    })

    it('ยอดใน DB เป็น null → คงพฤติกรรมเดิม ไม่บังคับหมายเหตุ/เพดาน', async () => {
      const wrapper = await save({ ...invoice({ grandTotalRounded: null }), grandTotalRounded: 1000 }, 5000)

      expect(warning).not.toHaveBeenCalled()
      expect(confirmSubmit).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ amount: 5000, allowOverpay: false })
    })
  })

  describe('keepForm / saving', () => {
    it('keepForm=true เปิดใหม่ไม่ล้างฟอร์ม · false ล้าง', async () => {
      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()
      wrapper.vm.paymentData.amount = 123

      await wrapper.setProps({ isShowModal: false, keepForm: true })
      await wrapper.setProps({ isShowModal: true })
      expect(wrapper.vm.paymentData.amount).toBe(123)

      await wrapper.setProps({ isShowModal: false, keepForm: false })
      await wrapper.setProps({ isShowModal: true })
      expect(wrapper.vm.paymentData.amount).toBe(1000)
    })

    it('saving=true → ไม่ emit ซ้ำ', async () => {
      const wrapper = createWrapper(null, { grandTotalRounded: 1000, saving: true })
      await flushPromises()
      wrapper.vm.paymentData.amount = 500
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.onSavePayment()

      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })
  })

  describe('contract ของการส่งซ้ำด้วย key เดิม', () => {
    it('ปัด Amount 2 ตำแหน่ง และกดส่งซ้ำได้ InvoiceNumber/Amount/Payment/PaymentDate ค่าเดิมเป๊ะ', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 0, 2, 23, 59, 59, 900))
      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()
      wrapper.vm.paymentData.amount = '100.005'

      await wrapper.vm.onSavePayment()
      vi.setSystemTime(new Date(2026, 0, 3, 10, 0, 0))
      await wrapper.setProps({ isShowModal: false, keepForm: true })
      await wrapper.setProps({ isShowModal: true })
      await wrapper.vm.onSavePayment()
      vi.useRealTimers()

      const [[first], [second]] = wrapper.emitted('save-payment')
      expect(first.amount).toBe(100.01)
      expect(second.amount).toBe(first.amount)
      expect(second.invoiceNumber).toBe(first.invoiceNumber)
      expect(second.payment).toBe(first.payment)
      expect(second.paymentDate.getTime()).toBe(first.paymentDate.getTime())
    })
  })

  describe('สลิป', () => {
    async function filled(amount = 500) {
      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()
      wrapper.vm.paymentData.amount = amount
      return wrapper
    }

    it('กำลังบีบรูป → ไม่ emit ไม่ถาม', async () => {
      const wrapper = await filled()
      wrapper.vm.compressingSlip = true

      await wrapper.vm.onSavePayment()

      expect(confirmSubmit).not.toHaveBeenCalled()
      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })

    it('รูปใช้ไม่ได้ + ยกเลิก → อยู่ในฟอร์มเดิม ไม่ emit', async () => {
      confirmSubmit.mockImplementationOnce(() => {})
      const wrapper = await filled()
      wrapper.vm.slipFailed = true

      await wrapper.vm.onSavePayment()

      expect(confirmSubmit.mock.calls[0][1]).toBe('view.sale.invoiceDetail.validation.slipUnusableTitle')
      expect(wrapper.vm.slipFailed).toBe(true)
      expect(wrapper.vm.paymentData.amount).toBe(500)
      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })

    it('รูปใช้ไม่ได้ + ยืนยัน → บันทึกโดยไม่มีสลิป คง addAnother', async () => {
      const wrapper = await filled()
      wrapper.vm.slipFailed = true

      await wrapper.vm.onSavePayment(true)

      expect(wrapper.vm.slipFailed).toBe(false)
      expect(wrapper.emitted('save-payment')).toHaveLength(1)
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ receiptImage: null, addAnother: true })
    })

    it('ยืนยันไม่แนบสลิปแล้ว validation ปกติยังทำงาน', async () => {
      const wrapper = await filled(0)
      wrapper.vm.slipFailed = true

      await wrapper.vm.onSavePayment()

      expect(warning).toHaveBeenCalledWith('view.sale.invoiceDetail.validation.amountRequired', expect.anything())
      expect(wrapper.emitted('save-payment')).toBeFalsy()
    })

    it('รับเกิน: ถามเรื่องสลิปก่อน แล้วถามรับเกินต่อ emit ครั้งเดียว', async () => {
      const wrapper = await filled(1050)
      await wrapper.setProps({ invoiceData: { invoiceNumber: 'INV-0001', currencyUnit: 'THB', grandTotalRounded: 1000 } })
      wrapper.vm.paymentData.remark = 'ปัดขึ้น'
      wrapper.vm.slipFailed = true

      await wrapper.vm.onSavePayment()

      expect(confirmSubmit.mock.calls.map((call) => call[1])).toEqual([
        'view.sale.invoiceDetail.validation.slipUnusableTitle',
        'view.sale.invoiceDetail.confirmOverpayTitle'
      ])
      expect(wrapper.emitted('save-payment')).toHaveLength(1)
      expect(wrapper.emitted('save-payment')[0][0]).toMatchObject({ allowOverpay: true, receiptImage: null })
    })

    it('ล้างฟอร์มแต่ละครั้ง prop reset ของ UploadImage เปลี่ยนจริง และสลิปเดิมหาย', async () => {
      const wrapper = createWrapper()
      await flushPromises()
      const before = wrapper.vm.resetUpload
      wrapper.vm.compressedImage = 'old'

      wrapper.vm.initializePaymentData()

      expect(wrapper.vm.resetUpload).toBe(!before)
      expect(wrapper.vm.compressedImage).toBe(null)
    })
  })

  describe('บันทึกและเพิ่มอีกประเภท', () => {
    it('onSavePayment(true) ส่ง addAnother · ปุ่มปกติเป็น false', async () => {
      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()
      wrapper.vm.paymentData.paymentMethod = 'alipay'
      await wrapper.vm.$nextTick()
      wrapper.vm.paymentData.amount = 500

      await wrapper.vm.onSavePayment(true)
      await wrapper.vm.onSavePayment()

      const [[first], [second]] = wrapper.emitted('save-payment')
      expect(first).toMatchObject({ payment: 6, paymentName: 'อาลีเพย์ (Alipay)', addAnother: true, bankCode: null })
      expect(second.addAnother).toBe(false)
    })

    it('startNextPayment โฟกัสช่องวิธีชำระแบบไม่เลื่อนจอ', () => {
      const focus = vi.fn()
      const querySelector = vi.fn(() => ({ focus }))
      const context = {
        remainingAmount: 600,
        initializePaymentData: vi.fn(),
        $nextTick: (callback) => callback(),
        $refs: { methodSelect: { $el: { querySelector } } }
      }

      PaymentRecordModal.methods.startNextPayment.call(context, { payment: 1, amount: 400 })

      expect(querySelector).toHaveBeenCalledWith('[role="combobox"]')
      expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    })

    it('startNextPayment: ล้างฟอร์ม เติมยอดคงเหลือใหม่ · ครบยอดคืน false', async () => {
      const wrapper = createWrapper(null, { grandTotalRounded: 1000 })
      await flushPromises()
      wrapper.vm.paymentData.paymentMethod = 'cash'
      await wrapper.vm.$nextTick()
      wrapper.vm.paymentData.remark = 'งวดแรก'

      await wrapper.setProps({ paidAmount: 400 })
      expect(wrapper.vm.startNextPayment({ payment: 1, amount: 400 })).toBe(true)
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.paymentData).toMatchObject({ amount: 600, paymentMethod: null, paymentId: null, remark: '' })
      expect(wrapper.vm.recordedMessage).toContain('"remaining":"600.00"')

      await wrapper.setProps({ paidAmount: 1000 })
      expect(wrapper.vm.startNextPayment({ payment: 1, amount: 600 })).toBe(false)
    })
  })
})
