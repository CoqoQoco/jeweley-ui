import { describe, it, expect, vi, beforeEach } from 'vitest'

const mocks = vi.hoisted(() => ({
  checkCardPrinterReady: vi.fn(),
  printCard: vi.fn(),
  generate: vi.fn(),
  error: vi.fn(),
  success: vi.fn(),
  warning: vi.fn()
}))

vi.mock('@/services/helper/pdf/guarantee-card/guarantee-card-printer-check.js', () => ({
  checkCardPrinterReady: mocks.checkCardPrinterReady
}))
vi.mock('@/services/api/print-bridge-service.js', () => ({ printCard: mocks.printCard }))
vi.mock('@/services/helper/pdf/guarantee-card/guarantee-card-pdf-integration.js', () => ({
  guaranteeCardPdfService: { generateGuaranteeCardPDF: mocks.generate }
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({
  error: mocks.error,
  success: mocks.success,
  warning: mocks.warning
}))

vi.mock('@/stores/modules/master/loading-store.js', () => ({
  useLoadingStore: () => ({ showLoading: vi.fn(), hideLoading: vi.fn() })
}))

import InvoiceDetailView from './index-view.vue'

function makeCtx() {
  return {
    invoiceData: { invoiceNumber: 'INV-1' },
    invoiceStore: { createPrintLog: vi.fn().mockResolvedValue({}) },
    guaranteeHistoryVersion: 0,
    guaranteeCardBusy: false,
    showGuaranteeModal: true,
    $t: (key) => key
  }
}

const payload = {
  cards: [{ stockNumber: 'A', gemRows: [] }],
  signerTitle: 'GM',
  mode: 'card',
  printerName: 'ZC300'
}

describe('handleConfirmGuaranteePrint โหมดบัตร', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => m.mockReset())
    mocks.generate.mockResolvedValue({ images: ['abc'] })
    mocks.printCard.mockResolvedValue({ success: true })
  })

  it('bridge/เครื่องพิมพ์ไม่พร้อม → ไม่บันทึก log ไม่ render ไม่พิมพ์', async () => {
    mocks.checkCardPrinterReady.mockResolvedValue({ ok: false, reason: 'bridgeDown' })
    const ctx = makeCtx()
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    expect(ctx.invoiceStore.createPrintLog).not.toHaveBeenCalled()
    expect(mocks.generate).not.toHaveBeenCalled()
    expect(mocks.printCard).not.toHaveBeenCalled()
    expect(mocks.error).toHaveBeenCalled()
    expect(ctx.showGuaranteeModal).toBe(true)
  })

  it('พร้อม → log (data.mode=card) แล้วพิมพ์ด้วย printCard', async () => {
    mocks.checkCardPrinterReady.mockResolvedValue({ ok: true })
    const ctx = makeCtx()
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    const logArg = ctx.invoiceStore.createPrintLog.mock.calls[0][0]
    expect(JSON.parse(logArg.data).mode).toBe('card')
    expect(mocks.printCard).toHaveBeenCalledWith({ printerName: 'ZC300', images: ['abc'] })
    expect(ctx.guaranteeHistoryVersion).toBe(1)
    expect(ctx.showGuaranteeModal).toBe(false)
  })

  it('render ล้มเหลว → ไม่บันทึก log', async () => {
    mocks.checkCardPrinterReady.mockResolvedValue({ ok: true })
    mocks.generate.mockRejectedValue(new Error('render fail'))
    const ctx = makeCtx()
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    expect(ctx.invoiceStore.createPrintLog).not.toHaveBeenCalled()
    expect(mocks.printCard).not.toHaveBeenCalled()
    expect(mocks.error).toHaveBeenCalled()
  })

  it('ลำดับ: เช็ก → render → log → พิมพ์', async () => {
    const order = []
    mocks.checkCardPrinterReady.mockImplementation(async () => (order.push('check'), { ok: true }))
    mocks.generate.mockImplementation(async () => (order.push('render'), { images: ['a'] }))
    mocks.printCard.mockImplementation(async () => order.push('print'))
    const ctx = makeCtx()
    ctx.invoiceStore.createPrintLog = vi.fn(async () => order.push('log'))
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    expect(order).toEqual(['check', 'render', 'log', 'print'])
  })

  it('เกิน 20 ใบ → ส่งเป็นชุดละ 20 ต่อเนื่อง log ครั้งเดียว', async () => {
    mocks.checkCardPrinterReady.mockResolvedValue({ ok: true })
    mocks.generate.mockResolvedValue({ images: Array.from({ length: 45 }, (_, i) => `i${i}`) })
    const ctx = makeCtx()
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    expect(ctx.invoiceStore.createPrintLog).toHaveBeenCalledTimes(1)
    expect(mocks.printCard.mock.calls.map((c) => c[0].images.length)).toEqual([20, 20, 5])
  })

  it('บันทึก log ล้ม (5xx/network) → แจ้ง error ไม่พิมพ์ ไม่เพิ่ม history version และปล่อย busy', async () => {
    mocks.checkCardPrinterReady.mockResolvedValue({ ok: true })
    const ctx = makeCtx()
    ctx.invoiceStore.createPrintLog = vi.fn().mockRejectedValue(new Error('500'))
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    expect(mocks.printCard).not.toHaveBeenCalled()
    expect(mocks.error).toHaveBeenCalledWith('view.sale.guaranteeCard.error.logFailed', 'view.sale.guaranteeCard.error.logFailedTitle')
    expect(mocks.warning).not.toHaveBeenCalled()
    expect(ctx.guaranteeHistoryVersion).toBe(0)
    expect(ctx.guaranteeCardBusy).toBe(false)
    expect(ctx.showGuaranteeModal).toBe(true)
  })

  it('ชุดที่ 2 ล้ม → แจ้งจำนวนที่พิมพ์แล้ว (partialFailed)', async () => {
    mocks.checkCardPrinterReady.mockResolvedValue({ ok: true })
    mocks.generate.mockResolvedValue({ images: Array.from({ length: 30 }, (_, i) => `i${i}`) })
    mocks.printCard.mockResolvedValueOnce({ success: true }).mockRejectedValueOnce(new Error('jam'))
    const ctx = makeCtx()
    ctx.$t = vi.fn((key) => key)
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    expect(ctx.$t).toHaveBeenCalledWith(
      'view.sale.guaranteeCard.card.partialFailed',
      expect.objectContaining({ done: 20, total: 30 })
    )
  })

  it('เรียกซ้อนขณะยังพิมพ์อยู่ → ครั้งที่สองไม่ log/พิมพ์ และปล่อย busy เมื่อจบ', async () => {
    mocks.checkCardPrinterReady.mockResolvedValue({ ok: true })
    const ctx = makeCtx()
    const first = InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, payload)
    await first
    expect(mocks.checkCardPrinterReady).toHaveBeenCalledTimes(1)
    expect(ctx.invoiceStore.createPrintLog).toHaveBeenCalledTimes(1)
    expect(mocks.printCard).toHaveBeenCalledTimes(1)
    expect(ctx.guaranteeCardBusy).toBe(false)
  })

  it('โหมด a4 → ไม่เช็ก bridge ไม่เรียก printCard', async () => {
    const ctx = makeCtx()
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, { cards: payload.cards, signerTitle: 'GM' })
    expect(mocks.checkCardPrinterReady).not.toHaveBeenCalled()
    expect(mocks.printCard).not.toHaveBeenCalled()
    expect(mocks.generate).toHaveBeenCalledWith(payload.cards, expect.objectContaining({ download: true }))
  })
})
