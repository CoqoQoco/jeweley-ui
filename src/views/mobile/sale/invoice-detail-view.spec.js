import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import MobileInvoiceDetailView from './invoice-detail-view.vue'

// Mock sweetAlerts — confirmSubmit เรียก cb ทันที (isConfirmed: true)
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

const mockCreatePayment = vi.fn()
const mockDeletePayment = vi.fn()
const mockFetchCancelWithSaleOrder = vi.fn()

vi.mock('@/stores/modules/api/sale/invoice-store.js', () => ({
  useInvoiceApiStore: vi.fn(() => ({
    createPayment: mockCreatePayment,
    deletePayment: mockDeletePayment,
    fetchCancelWithSaleOrder: mockFetchCancelWithSaleOrder,
    fetchGuaranteePrintCount: vi.fn().mockResolvedValue(0),
    fetchGet: vi.fn()
  }))
}))

vi.mock('@/stores/modules/api/sale/certificate-store.js', () => ({
  useCertificateApiStore: vi.fn(() => ({
    fetchByInvoice: vi.fn().mockResolvedValue({ data: [], total: 0 })
  }))
}))

vi.mock('@/stores/modules/api/sale/sale-order-store.js', () => ({
  usrSaleOrderApiStore: vi.fn(() => ({
    fetchGet: vi.fn()
  }))
}))

vi.mock('@/stores/modules/authen/authen-store.js', () => ({
  useAuthStore: vi.fn(() => ({
    getUser: { firstName: 'Test', lastName: 'User', username: 'testuser' }
  }))
}))

const mockLoadInvoiceContext = vi.fn()

vi.mock('@/services/helper/invoice/build-invoice-pdf-data.js', () => ({
  loadInvoiceContext: (...args) => mockLoadInvoiceContext(...args),
  toInvoicePdfData: vi.fn()
}))

import { success, warning } from '@/services/alert/sweetAlerts.js'

function baseInvoiceData(overrides = {}) {
  return {
    invoiceNumber: 'INV-0001',
    soNumber: 'SO-0001',
    grandTotalRounded: 10000,
    deposit: 0,
    payments: [],
    currencyUnit: 'THB',
    ...overrides
  }
}

function createWrapper({ invoiceData = baseInvoiceData(), invoiceItems = [] } = {}) {
  mockLoadInvoiceContext.mockResolvedValue({ invoiceData, invoiceItems })

  const pinia = createPinia()
  return shallowMount(MobileInvoiceDetailView, {
    global: {
      plugins: [pinia],
      mocks: {
        $t: (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key),
        $route: { params: { invoiceNumber: 'INV-0001' } },
        $router: { push: vi.fn(), back: vi.fn() }
      },
      stubs: {
        SoItemCard: true,
        PaymentRecordSheet: true,
        InputTextGeneric: true,
        CheckboxGeneric: true,
        ReceiptPrintAction: true
      }
    }
  })
}

const PAYLOAD = {
  invoiceNumber: 'INV-0001',
  paymentDate: new Date('2026-09-09T00:00:00.000Z'),
  amount: 5000,
  payment: 1,
  paymentName: 'เงินสด',
  allowOverpay: false
}

function httpError(status) {
  const err = new Error('http')
  if (status) err.response = { status }
  return err
}

describe('MobileInvoiceDetailView — Payment', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('handleSavePayment (FormData ต้องมี key ครบและชื่อถูกตาม backend contract)', () => {
    it('a) field บังคับครบ + field optional ไม่ส่งเมื่อว่าง', async () => {
      mockCreatePayment.mockResolvedValue({ success: true })
      const wrapper = createWrapper()
      await flushPromises()

      const paymentDate = new Date('2026-09-09T00:00:00.000Z')
      await wrapper.vm.handleSavePayment({
        invoiceNumber: 'INV-0001',
        paymentDate,
        amount: 5000,
        payment: 1,
        paymentName: 'เงินสด',
        bankCode: null,
        bankBranch: null,
        referenceNumber: null,
        remark: null,
        receiptImage: null
      })
      await flushPromises()

      expect(mockCreatePayment).toHaveBeenCalledTimes(1)
      const formData = mockCreatePayment.mock.calls[0][0]
      expect(formData instanceof FormData).toBe(true)
      expect(formData.get('InvoiceNumber')).toBe('INV-0001')
      expect(formData.get('PaymentDate')).toBe(paymentDate.toISOString())
      expect(formData.get('Amount')).toBe('5000')
      expect(formData.get('Payment')).toBe('1')
      expect(formData.get('PaymentName')).toBe('เงินสด')
      expect(formData.get('BankCode')).toBe(null)
      expect(formData.get('BankBranch')).toBe(null)
      expect(formData.get('ReferenceNumber')).toBe(null)
      expect(formData.get('Remark')).toBe(null)
      expect(formData.get('ReceiptImage')).toBe(null)
    })

    it('b) field optional ครบ (โอนเงิน + รูปสลิป) → FormData มีครบทุก key', async () => {
      mockCreatePayment.mockResolvedValue({ success: true })
      const wrapper = createWrapper()
      await flushPromises()

      const receiptFile = new File(['x'], 'slip.jpg', { type: 'image/jpeg' })
      const paymentDate = new Date('2026-09-09T00:00:00.000Z')
      await wrapper.vm.handleSavePayment({
        invoiceNumber: 'INV-0001',
        paymentDate,
        amount: 3000,
        payment: 2,
        paymentName: 'โอนเงิน',
        bankCode: 'KBANK',
        bankBranch: null,
        referenceNumber: 'REF123',
        remark: 'จ่ายงวดที่ 2',
        receiptImage: receiptFile
      })
      await flushPromises()

      const formData = mockCreatePayment.mock.calls[0][0]
      expect(formData.get('BankCode')).toBe('KBANK')
      expect(formData.get('ReferenceNumber')).toBe('REF123')
      expect(formData.get('Remark')).toBe('จ่ายงวดที่ 2')
      expect(formData.get('ReceiptImage')).toBe(receiptFile)
    })

    it('c) สำเร็จ → success alert + reload ข้อมูล + ปิด sheet', async () => {
      mockCreatePayment.mockResolvedValue({ success: true })
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.showPaymentSheet = true

      mockLoadInvoiceContext.mockClear()

      await wrapper.vm.handleSavePayment({
        invoiceNumber: 'INV-0001',
        paymentDate: new Date(),
        amount: 5000,
        payment: 1,
        paymentName: 'เงินสด',
        bankCode: null,
        bankBranch: null,
        referenceNumber: null,
        remark: null,
        receiptImage: null
      })
      await flushPromises()

      expect(success).toHaveBeenCalledWith('view.mobile.sale.invoicePaymentSuccessMsg')
      expect(mockLoadInvoiceContext).toHaveBeenCalledTimes(1)
      expect(wrapper.vm.showPaymentSheet).toBe(false)
    })

    it('d) backend ตอบ falsy = ไม่รู้ผล → ไม่ success, คง sheet และ key ไว้', async () => {
      mockCreatePayment.mockResolvedValue(null)
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.showPaymentSheet = true

      await wrapper.vm.handleSavePayment(PAYLOAD)

      expect(success).not.toHaveBeenCalled()
      expect(wrapper.vm.showPaymentSheet).toBe(true)
      expect(wrapper.vm.paymentOutcomeUnknown).toBe(true)
      expect(wrapper.vm.paymentKey).toBeTruthy()
      expect(warning.mock.calls).toEqual([['view.mobile.sale.invoicePaymentSheetOutcomeUnknownMsg']])
    })
  })

  describe('วงจร IdempotencyKey', () => {
    const keyAt = (i) => mockCreatePayment.mock.calls[i][0].get('IdempotencyKey')

    async function open() {
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.showPaymentSheet = true
      return wrapper
    }

    it.each([undefined, 500, 504])('ไม่รู้ผล (status %s) → ลองใหม่ใช้ key เดิม', async (status) => {
      mockCreatePayment.mockRejectedValueOnce(httpError(status)).mockResolvedValueOnce({ paymentRunning: 1 })
      const wrapper = await open()

      await wrapper.vm.handleSavePayment(PAYLOAD)
      expect(wrapper.vm.showPaymentSheet).toBe(true)
      expect(wrapper.vm.paymentOutcomeUnknown).toBe(true)
      await wrapper.vm.handleSavePayment(PAYLOAD)

      expect(keyAt(0)).toBeTruthy()
      expect(keyAt(1)).toBe(keyAt(0))
      expect(mockCreatePayment.mock.calls[1][0].get('AllowOverpay')).toBe('false')
      expect(wrapper.vm.paymentKey).toBe(null)
      expect(wrapper.vm.showPaymentSheet).toBe(false)
    })

    it('4xx → คง sheet, โหลดใบใหม่, ครั้งถัดไปใช้ key ใหม่', async () => {
      mockCreatePayment.mockRejectedValue(httpError(400))
      const wrapper = await open()
      mockLoadInvoiceContext.mockClear()

      await wrapper.vm.handleSavePayment(PAYLOAD)
      await wrapper.vm.handleSavePayment(PAYLOAD)

      expect(wrapper.vm.showPaymentSheet).toBe(true)
      expect(wrapper.vm.paymentOutcomeUnknown).toBe(false)
      expect(mockLoadInvoiceContext).toHaveBeenCalledTimes(2)
      expect(keyAt(1)).not.toBe(keyAt(0))
    })

    it('โหลดใบใหม่ล้มเอง → key และข้อมูลใบเดิมยังอยู่', async () => {
      mockCreatePayment.mockRejectedValue(httpError())
      const wrapper = await open()
      mockLoadInvoiceContext.mockRejectedValue(new Error('offline'))
      vi.spyOn(console, 'error').mockImplementation(() => {})

      await wrapper.vm.handleSavePayment(PAYLOAD)

      expect(wrapper.vm.paymentKey).toBeTruthy()
      expect(wrapper.vm.invoiceData).toBeTruthy()
      expect(wrapper.vm.isLoading).toBe(false)
      expect(wrapper.vm.savingPayment).toBe(false)
    })

    it('กดซ้ำระหว่างรอ → ยิงครั้งเดียว', async () => {
      let resolve
      mockCreatePayment.mockReturnValue(new Promise((r) => (resolve = r)))
      const wrapper = await open()

      const first = wrapper.vm.handleSavePayment(PAYLOAD)
      await wrapper.vm.handleSavePayment(PAYLOAD)
      expect(mockCreatePayment).toHaveBeenCalledTimes(1)

      resolve({ paymentRunning: 1 })
      await first
      expect(wrapper.vm.savingPayment).toBe(false)
    })
  })

  describe('server บันทึกแล้วแต่ response หาย', () => {
    const serveRecorded = () =>
      mockLoadInvoiceContext.mockImplementation(async () => ({
        invoiceData: baseInvoiceData({
          payments: [{ amount: 10000, idempotencyKey: mockCreatePayment.mock.calls[0][0].get('IdempotencyKey') }]
        }),
        invoiceItems: []
      }))

    it('โหลดใบใหม่พบ key → ปิด sheet แจ้งสำเร็จครั้งเดียว', async () => {
      mockCreatePayment.mockRejectedValue(httpError())
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.showPaymentSheet = true
      serveRecorded()

      await wrapper.vm.handleSavePayment(PAYLOAD)

      expect(wrapper.vm.showPaymentSheet).toBe(false)
      expect(wrapper.vm.paymentKey).toBe(null)
      expect(success.mock.calls).toEqual([['view.mobile.sale.invoicePaymentSuccessMsg']])
    })

    it('ไม่รู้ผล แล้วได้ 4xx และพบ key หลังโหลดใหม่ → ข้อความรายการก่อนหน้า', async () => {
      mockCreatePayment.mockRejectedValueOnce(httpError()).mockRejectedValueOnce(httpError(400))
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.showPaymentSheet = true
      await wrapper.vm.handleSavePayment(PAYLOAD)

      const key = mockCreatePayment.mock.calls[0][0].get('IdempotencyKey')
      mockLoadInvoiceContext
        .mockResolvedValueOnce({ invoiceData: baseInvoiceData(), invoiceItems: [] })
        .mockResolvedValueOnce({
          invoiceData: baseInvoiceData({ payments: [{ amount: 5000, idempotencyKey: key }] }),
          invoiceItems: []
        })

      await wrapper.vm.handleSavePayment(PAYLOAD)

      expect(wrapper.vm.showPaymentSheet).toBe(false)
      expect(warning.mock.calls.at(-1)).toEqual(['view.mobile.sale.invoicePaymentSheetPreviousRecordedMsg'])
      expect(success).not.toHaveBeenCalled()
    })
  
    it.each(['submit', 'open'])('บันทึกเสร็จหลังโหลดครั้งแรก → ตรวจพบตอน %s แจ้งว่าเป็นรายการก่อนหน้า', async (action) => {
      mockCreatePayment.mockRejectedValue(httpError())
      const wrapper = createWrapper()
      await flushPromises()
      wrapper.vm.showPaymentSheet = true
      await wrapper.vm.handleSavePayment(PAYLOAD)
      wrapper.vm.showPaymentSheet = false
      serveRecorded()

      if (action === 'submit') await wrapper.vm.handleSavePayment(PAYLOAD)
      else await wrapper.vm.openPaymentForm()

      expect(mockCreatePayment).toHaveBeenCalledTimes(1)
      expect(wrapper.vm.showPaymentSheet).toBe(false)
      expect(warning.mock.calls.at(-1)).toEqual(['view.mobile.sale.invoicePaymentSheetPreviousRecordedMsg'])
      expect(success).not.toHaveBeenCalled()
    })
  })

  describe('confirmDeletePayment / deletePayment', () => {
    it('e) ลบสำเร็จ → เรียก deletePayment ด้วย paymentRunning + reload + success', async () => {
      mockDeletePayment.mockResolvedValue({ success: true })
      const wrapper = createWrapper({
        invoiceData: baseInvoiceData({ payments: [{ running: 99, amount: 1000, paymentDate: '2026-09-01' }] })
      })
      await flushPromises()

      mockLoadInvoiceContext.mockClear()

      wrapper.vm.confirmDeletePayment({ running: 99, amount: 1000, paymentDate: '2026-09-01' })
      await flushPromises()

      expect(mockDeletePayment).toHaveBeenCalledWith({ formValue: { paymentRunning: 99 } })
      expect(success).toHaveBeenCalledWith('view.mobile.sale.invoiceDeletePaymentSuccessMsg')
      expect(mockLoadInvoiceContext).toHaveBeenCalledTimes(1)
    })

    it('f) payment ไม่มี running → ไม่เรียก API', async () => {
      const wrapper = createWrapper()
      await flushPromises()

      await wrapper.vm.deletePayment({ amount: 1000 })

      expect(mockDeletePayment).not.toHaveBeenCalled()
    })
  })

  describe('showRecordPaymentBtn', () => {
    it('g) ยังค้างชำระ (partial) → แสดงปุ่มบันทึกรับเงิน', async () => {
      const wrapper = createWrapper({
        invoiceData: baseInvoiceData({ grandTotalRounded: 10000, deposit: 0, payments: [{ amount: 3000 }] })
      })
      await flushPromises()

      expect(wrapper.vm.paymentStatus).toBe('partial')
      expect(wrapper.vm.showRecordPaymentBtn).toBe(true)
    })

    it('h) จ่ายครบแล้ว (paid) → ไม่แสดงปุ่มบันทึกรับเงิน', async () => {
      const wrapper = createWrapper({
        invoiceData: baseInvoiceData({ grandTotalRounded: 10000, deposit: 0, payments: [{ amount: 10000 }] })
      })
      await flushPromises()

      expect(wrapper.vm.paymentStatus).toBe('paid')
      expect(wrapper.vm.showRecordPaymentBtn).toBe(false)
    })
  })
})
