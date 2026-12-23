import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import InvoiceDetailView from './index-view.vue'
import usePaymentSubmit from '@/composables/usePaymentSubmit.js'

vi.mock('@/services/alert/sweetAlerts.js', () => {
  const api = { confirmSubmit: vi.fn(), warning: vi.fn(), success: vi.fn(), error: vi.fn(), info: vi.fn() }
  return { default: api, ...api }
})

import { success, error, warning } from '@/services/alert/sweetAlerts.js'

const PAYLOAD = {
  invoiceNumber: 'INV-0001',
  paymentDate: new Date('2026-09-09T00:00:00.000Z'),
  amount: 1050,
  payment: 1,
  paymentName: 'เงินสด (Cash)',
  remark: 'ปัดขึ้น',
  allowOverpay: true
}

function httpError(status) {
  const err = new Error('http')
  if (status) err.response = { status }
  return err
}

// เรียก method ของหน้าบน context จำลอง — หน้าเต็มมี dependency ของ PDF/พิมพ์จำนวนมากที่ไม่เกี่ยวกับ flow นี้
function createContext(createPayment) {
  const ctx = {
    ...InvoiceDetailView.data.call({}),
    ...usePaymentSubmit.data(),
    invoiceData: { invoiceNumber: 'INV-0001', payments: [] },
    showPaymentModal: true,
    invoiceStore: { createPayment },
    loadInvoiceData: vi.fn().mockResolvedValue(),
    $t: (key) => key
  }
  Object.assign(ctx, usePaymentSubmit.methods)
  for (const name of ['reloadPaymentInvoice', 'setPaymentFormVisible', 'paymentMessages']) {
    ctx[name] = InvoiceDetailView.methods[name]
  }
  return ctx
}

const keyAt = (mock, i) => mock.mock.calls[i][0].get('IdempotencyKey')

describe('InvoiceDetailView (web) — handleSavePayment', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('สำเร็จ → ส่ง IdempotencyKey/AllowOverpay, ปิด modal, ล้าง key, โหลดใบใหม่', async () => {
    const create = vi.fn().mockResolvedValue({ paymentRunning: 'R1' })
    const ctx = createContext(create)

    await ctx.handleSavePayment(PAYLOAD)

    const formData = create.mock.calls[0][0]
    expect(formData.get('IdempotencyKey')).toBeTruthy()
    expect(formData.get('AllowOverpay')).toBe('true')
    expect(ctx.showPaymentModal).toBe(false)
    expect(ctx.paymentKey).toBe(null)
    expect(ctx.loadInvoiceData).toHaveBeenCalledWith('INV-0001')
    expect(success).toHaveBeenCalledTimes(1)
  })

  it('กดซ้ำระหว่างรอ → ยิงครั้งเดียว', async () => {
    let resolve
    const create = vi.fn().mockReturnValue(new Promise((r) => (resolve = r)))
    const ctx = createContext(create)

    const first = ctx.handleSavePayment(PAYLOAD)
    await ctx.handleSavePayment(PAYLOAD)
    expect(create).toHaveBeenCalledTimes(1)
    expect(ctx.savingPayment).toBe(true)

    resolve({ paymentRunning: 'R1' })
    await first
    expect(ctx.savingPayment).toBe(false)
  })

  it.each([undefined, 500])('ไม่รู้ผล (status %s) → คง modal และใช้ key เดิม แม้โหลดใบใหม่ล้ม', async (status) => {
    const create = vi.fn().mockRejectedValue(httpError(status))
    const ctx = createContext(create)
    ctx.loadInvoiceData.mockRejectedValue(new Error('offline'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await ctx.handleSavePayment(PAYLOAD)
    await ctx.handleSavePayment(PAYLOAD)

    expect(keyAt(create, 1)).toBe(keyAt(create, 0))
    expect(ctx.showPaymentModal).toBe(true)
    expect(ctx.paymentOutcomeUnknown).toBe(true)
    expect(ctx.savingPayment).toBe(false)
    expect(error).not.toHaveBeenCalled()
    expect(warning.mock.calls).toEqual([
      ['view.sale.invoiceDetail.validation.paymentOutcomeUnknown'],
      ['view.sale.invoiceDetail.validation.paymentOutcomeUnknown']
    ])
  })

  it('4xx → คง modal, โหลดใบใหม่, ครั้งถัดไปใช้ key ใหม่', async () => {
    const create = vi.fn().mockRejectedValue(httpError(400))
    const ctx = createContext(create)

    await ctx.handleSavePayment(PAYLOAD)
    await ctx.handleSavePayment(PAYLOAD)

    expect(keyAt(create, 1)).not.toBe(keyAt(create, 0))
    expect(ctx.showPaymentModal).toBe(true)
    expect(ctx.paymentOutcomeUnknown).toBe(false)
    expect(ctx.loadInvoiceData).toHaveBeenCalledTimes(2)
    expect(success).not.toHaveBeenCalled()
  })

  describe('server บันทึกแล้วแต่ response หาย', () => {
    // โหลดใบใหม่แล้ว "พบรายการ" ที่มี key เดียวกับที่ส่งครั้งแรก
    const serveRecorded = (ctx, create) => async () => {
      ctx.invoiceData = { invoiceNumber: 'INV-0001', payments: [{ idempotencyKey: keyAt(create, 0) }] }
    }
    const previous = 'view.sale.invoiceDetail.success.previousPaymentRecorded'
    const recorded = 'view.sale.invoiceDetail.success.recordPayment'

    it('โหลดใบใหม่พบ key → ปิดฟอร์ม ล้าง key แจ้งสำเร็จครั้งเดียว', async () => {
      const create = vi.fn().mockRejectedValue(httpError())
      const ctx = createContext(create)
      ctx.loadInvoiceData.mockImplementation(serveRecorded(ctx, create))

      await ctx.handleSavePayment(PAYLOAD)

      expect(ctx.showPaymentModal).toBe(false)
      expect(ctx.paymentKey).toBe(null)
      expect(ctx.paymentOutcomeUnknown).toBe(false)
      expect(success.mock.calls).toEqual([[recorded]])
    })

    it.each(['submit', 'open'])('บันทึกเสร็จหลังโหลดครั้งแรก → ตรวจพบตอน %s ไม่ยิงซ้ำ', async (action) => {
      const create = vi.fn().mockRejectedValue(httpError())
      const ctx = createContext(create)
      vi.spyOn(console, 'error').mockImplementation(() => {})

      await ctx.handleSavePayment(PAYLOAD)
      ctx.showPaymentModal = false
      ctx.loadInvoiceData.mockImplementation(serveRecorded(ctx, create))
      if (action === 'submit') await ctx.handleSavePayment(PAYLOAD)
      else await ctx.openPaymentForm()

      expect(create).toHaveBeenCalledTimes(1)
      expect(ctx.showPaymentModal).toBe(false)
      expect(warning.mock.calls.at(-1)).toEqual([previous])
      expect(success).not.toHaveBeenCalled()
      expect(ctx.savingPayment).toBe(false)
    })

    it('เปิดฟอร์มขณะไม่รู้ผลและโหลดไม่สำเร็จ → เปิดได้ ส่งซ้ำด้วย key เดิม', async () => {
      const create = vi.fn().mockRejectedValueOnce(httpError()).mockResolvedValueOnce({ paymentRunning: 'R1' })
      const ctx = createContext(create)
      ctx.loadInvoiceData.mockRejectedValue(new Error('offline'))
      vi.spyOn(console, 'error').mockImplementation(() => {})

      await ctx.handleSavePayment(PAYLOAD)
      ctx.showPaymentModal = false
      await ctx.openPaymentForm()
      expect(ctx.showPaymentModal).toBe(true)
      expect(warning.mock.calls.at(-1)).toEqual(['view.sale.invoiceDetail.validation.paymentOutcomeUnknown'])
      await ctx.handleSavePayment(PAYLOAD)

      expect(keyAt(create, 1)).toBe(keyAt(create, 0))
      expect(ctx.paymentKey).toBe(null)
    })

    it('ไม่รู้ผล แล้วได้ 4xx และพบ key หลังโหลดใหม่ → ปิดฟอร์มพร้อมข้อความรายการก่อนหน้า', async () => {
      const create = vi.fn().mockRejectedValueOnce(httpError()).mockRejectedValueOnce(httpError(400))
      const ctx = createContext(create)
      await ctx.handleSavePayment(PAYLOAD)
      // โหลดก่อนส่งซ้ำยังไม่เห็น โหลดหลัง 400 จึงเห็น
      ctx.loadInvoiceData.mockResolvedValueOnce().mockImplementationOnce(serveRecorded(ctx, create))

      await ctx.handleSavePayment(PAYLOAD)

      expect(ctx.showPaymentModal).toBe(false)
      expect(ctx.paymentKey).toBe(null)
      expect(warning.mock.calls.at(-1)).toEqual([previous])
      expect(success).not.toHaveBeenCalled()
    })

    it('ไม่รู้ผล แล้วได้ 4xx แต่โหลดใบใหม่ไม่สำเร็จ → คง key และสถานะไม่รู้ผล', async () => {
      const create = vi.fn().mockRejectedValueOnce(httpError()).mockRejectedValueOnce(httpError(400))
      const ctx = createContext(create)
      ctx.loadInvoiceData.mockRejectedValue(new Error('offline'))
      vi.spyOn(console, 'error').mockImplementation(() => {})

      await ctx.handleSavePayment(PAYLOAD)
      await ctx.handleSavePayment(PAYLOAD)

      expect(ctx.paymentKey).toBe(keyAt(create, 0))
      expect(ctx.paymentOutcomeUnknown).toBe(true)
      expect(ctx.showPaymentModal).toBe(true)
      expect(success).not.toHaveBeenCalled()
      expect(warning.mock.calls.at(-1)).toEqual(['view.sale.invoiceDetail.validation.paymentOutcomeUnknown'])
    })
  })
})
