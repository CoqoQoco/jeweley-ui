import { describe, it, expect, vi, beforeEach } from 'vitest'

const generateInvoicePDF = vi.fn().mockResolvedValue()
const generateGuaranteeCardPDF = vi.fn().mockResolvedValue()
const generateCertificatePDF = vi.fn().mockResolvedValue({ previewUrl: 'blob:preview' })

vi.mock('@/services/helper/pdf/invoice/invoice-pdf-integration.js', () => ({
  invoicePdfService: { generateInvoicePDF: (...a) => generateInvoicePDF(...a) }
}))
vi.mock('@/services/helper/pdf/guarantee-card/guarantee-card-pdf-integration.js', () => ({
  guaranteeCardPdfService: { generateGuaranteeCardPDF: (...a) => generateGuaranteeCardPDF(...a) }
}))
vi.mock('@/services/helper/pdf/certificate/certificate-pdf-integration.js', () => ({
  certificatePdfService: { generateCertificatePDF: (...a) => generateCertificatePDF(...a) }
}))
const generateInvoiceSummaryPDF = vi.fn().mockResolvedValue()
const printGeneric = vi.fn().mockResolvedValue({})
vi.mock('@/services/helper/pdf/invoice-summary/invoice-summary-integration.js', () => ({
  invoiceSummaryPdfService: { generateInvoiceSummaryPDF: (...a) => generateInvoiceSummaryPDF(...a) }
}))
vi.mock('@/services/api/print-bridge-service.js', () => ({ printGeneric: (...a) => printGeneric(...a) }))
vi.mock('@/services/helper/print/continuous-print-payload.js', () => ({
  buildContinuousPrintModel: vi.fn().mockResolvedValue({ model: {}, logPayload: {} }),
  withBridgeDiagnostics: (payload) => payload
}))
const loading = { isLoading: false }
loading.showLoading = vi.fn(() => { loading.isLoading = true })
loading.hideLoading = vi.fn(() => { loading.isLoading = false })
vi.mock('@/stores/modules/master/loading-store.js', () => ({ useLoadingStore: () => loading }))
vi.mock('@/config/company-info.js', async (importOriginal) => ({
  ...(await importOriginal()),
  loadCompanyInfo: vi.fn().mockResolvedValue({ info: {} })
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({
  error: vi.fn(), success: vi.fn(), warning: vi.fn(), confirm: vi.fn()
}))

import InvoiceDetailView from './index-view.vue'
import { error } from '@/services/alert/sweetAlerts.js'

function makeCtx() {
  const createPrintLog = vi.fn().mockResolvedValue({})
  return {
    createPrintLog,
    ctx: {
      $t: (k) => k,
      invoiceStore: { createPrintLog },
      invoiceData: { invoiceNumber: 'SYS-1', soNumber: 'SO1' },
      invoiceItems: [],
      isMaterial: false,
      guaranteeHistoryVersion: 0,
      sellerName: '',
      isPrintingA4: false,
      printHistoryVersion: 0,
      showConfirmPrintModal: true,
      showClientRejection: vi.fn(),
      printA4Invoice: InvoiceDetailView.methods.printA4Invoice
    }
  }
}

function makeCertificateCtx() {
  const createCertificates = vi.fn().mockResolvedValue({})
  const ctx = {
    $t: (k) => k,
    certificateStore: { createCertificates, uploadImage: vi.fn() },
    invoiceData: { invoiceNumber: 'SYS-1', customerCode: 'C001' },
    certificateHistoryVersion: 0,
    lastCertificateData: null,
    previewSource: 'invoice',
    previewUrl: '',
    isShowPreviewModal: false,
    showClientRejection: vi.fn()
  }
  const names = [
    'handlePreviewCertificate',
    'handlePreviewDownload',
    'handleConfirmCertificatePrint',
    'saveCertificateHistory',
    'finishCertificatePrint',
    'closePreviewModal'
  ]
  names.forEach((name) => {
    ctx[name] = InvoiceDetailView.methods[name].bind(ctx)
  })
  return { createCertificates, ctx }
}

describe('invoice-detail certificate preview download keeps saveBrandAsCustomerDefault', () => {
  beforeEach(() => {
    generateCertificatePDF.mockClear()
    URL.revokeObjectURL = vi.fn()
  })

  it.each([true, false])('flag %s ถูกส่งต่อถึง createCertificates', async (flag) => {
    const { ctx, createCertificates } = makeCertificateCtx()
    await ctx.handlePreviewCertificate({
      certificates: [{ certificateNo: 'CT1', stockNumber: 'S1', itemNo: 1 }],
      signerTitle: 't',
      brand: { mode: 'customer', name: 'ABC', logoPath: 'brand/a.png' },
      saveBrandAsCustomerDefault: flag
    })
    ctx.handlePreviewDownload()
    await vi.waitFor(() => expect(ctx.certificateHistoryVersion).toBe(1))
    expect(createCertificates).toHaveBeenCalledTimes(1)
    expect(createCertificates.mock.calls[0][0].saveBrandAsCustomerDefault).toBe(flag)
  })
})

describe('invoice-detail print log sends invoiceRunning = system number', () => {
  beforeEach(() => {
    generateInvoicePDF.mockClear()
    generateGuaranteeCardPDF.mockClear()
  })

  it('a4 print with edited number', async () => {
    const { ctx, createPrintLog } = makeCtx()
    await InvoiceDetailView.methods.handleConfirmPrint.call(ctx, {
      invoiceNumber: 'EDITED-9',
      invoiceDate: new Date(),
      paperSize: 'a4',
      invoiceTemplate: 'standard'
    })
    expect(createPrintLog).toHaveBeenCalledTimes(1)
    expect(createPrintLog.mock.calls[0][0]).toMatchObject({ invoiceNumber: 'EDITED-9', invoiceRunning: 'SYS-1' })
  })

  it('guarantee card print', async () => {
    const { ctx, createPrintLog } = makeCtx()
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, { cards: [{ stockNumber: 'S1' }], signerTitle: 't' })
    expect(createPrintLog.mock.calls[0][0]).toMatchObject({ invoiceNumber: 'SYS-1', invoiceRunning: 'SYS-1', paperType: 'guarantee-card' })
  })

  it('guarantee card-pdf: log ล้ม (5xx) → ไม่ดาวน์โหลด PDF ไม่เพิ่ม history version', async () => {
    const { ctx, createPrintLog } = makeCtx()
    createPrintLog.mockRejectedValue(new Error('500'))
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, {
      cards: [{ stockNumber: 'S1' }],
      signerTitle: 't',
      mode: 'card-pdf'
    })
    expect(generateGuaranteeCardPDF).not.toHaveBeenCalled()
    expect(ctx.guaranteeHistoryVersion).toBe(0)
  })

  it('certificate: บันทึกประวัติล้ม → แจ้ง error ไม่ออก PDF', async () => {
    const ctx = {
      $t: (k) => k,
      saveCertificateHistory: vi.fn().mockResolvedValue(false),
      finishCertificatePrint: vi.fn()
    }
    await InvoiceDetailView.methods.handleConfirmCertificatePrint.call(ctx, { certificates: [], signerTitle: 't' })
    expect(ctx.finishCertificatePrint).not.toHaveBeenCalled()
  })

  it('guarantee card-pdf: log มี mode=card-pdf + brand (ไม่มีโลโก้) และ generate เป็น layout card + download', async () => {
    const { ctx, createPrintLog } = makeCtx()
    const brand = { mode: 'customer', name: 'ABC', logoPath: 'brand/a.png', logoDataUrl: 'data:image/png;base64,AAAA', showManufacturer: true }
    await InvoiceDetailView.methods.handleConfirmGuaranteePrint.call(ctx, {
      cards: [{ stockNumber: 'S1' }],
      signerTitle: 't',
      mode: 'card-pdf',
      brand
    })
    const data = JSON.parse(createPrintLog.mock.calls[0][0].data)
    expect(data.mode).toBe('card-pdf')
    expect(data.brand).toEqual({
      mode: 'customer',
      name: 'ABC',
      logoPath: 'brand/a.png',
      showManufacturer: true
    })
    expect(generateGuaranteeCardPDF.mock.calls[0][1]).toMatchObject({ download: true, layout: 'card', brand })
  })
})

const a4PrintData = { invoiceNumber: 'INV-9', invoiceDate: new Date(), paperSize: 'a4', invoiceTemplate: 'standard' }

describe('invoice-detail A4: บันทึกประวัติก่อนออกใบ', () => {
  const confirmPrint = (ctx, printData = a4PrintData) => InvoiceDetailView.methods.handleConfirmPrint.call(ctx, printData)

  beforeEach(() => {
    generateInvoicePDF.mockClear()
    generateInvoiceSummaryPDF.mockClear()
    printGeneric.mockClear()
    error.mockClear()
  })

  it.each([
    ['standard', generateInvoicePDF, 'a4'],
    ['summary', generateInvoiceSummaryPDF, 'a4-summary']
  ])('%s: log สำเร็จก่อน แล้วจึงสร้าง PDF และปิด drawer', async (invoiceTemplate, generate, paperType) => {
    const { ctx, createPrintLog } = makeCtx()
    let resolveLog
    createPrintLog.mockReturnValue(new Promise((resolve) => { resolveLog = resolve }))
    const pending = confirmPrint(ctx, { ...a4PrintData, invoiceTemplate })
    await Promise.resolve()
    expect(generate).not.toHaveBeenCalled()
    expect(ctx.showConfirmPrintModal).toBe(true)
    resolveLog({})
    await expect(pending).resolves.toBe(true)
    expect(createPrintLog.mock.calls[0][0].paperType).toBe(paperType)
    expect(createPrintLog.mock.calls[0][1]).toEqual({ skipError: true })
    expect(generate).toHaveBeenCalledTimes(1)
    expect(ctx.showConfirmPrintModal).toBe(false)
  })

  it('4xx: แสดงข้อความ API ไม่สร้าง PDF ไม่ปิด drawer', async () => {
    const { ctx, createPrintLog } = makeCtx()
    const rejection = { response: { status: 400, data: { message: 'cancelled' } } }
    createPrintLog.mockRejectedValue(rejection)
    await expect(confirmPrint(ctx)).resolves.toBe(false)
    expect(ctx.showClientRejection).toHaveBeenCalledWith(rejection)
    expect(generateInvoicePDF).not.toHaveBeenCalled()
    expect(ctx.showConfirmPrintModal).toBe(true)
    expect(ctx.isPrintingA4).toBe(false)
  })

  it.each([
    ['5xx', { response: { status: 500 } }],
    ['network', new Error('Network Error')]
  ])('%s: แจ้ง error ของใบแจ้งหนี้ ไม่สร้าง PDF ไม่ปิด drawer', async (label, rejection) => {
    const { ctx, createPrintLog } = makeCtx()
    createPrintLog.mockRejectedValue(rejection)
    await expect(confirmPrint(ctx)).resolves.toBe(false)
    expect(error).toHaveBeenCalledWith('view.sale.invoiceDetail.error.printLogFailed', 'view.sale.invoiceDetail.error.printLogFailedTitle')
    expect(generateInvoicePDF).not.toHaveBeenCalled()
    expect(ctx.showConfirmPrintModal).toBe(true)
    expect(ctx.isPrintingA4).toBe(false)
  })

  it('loading เปิดตลอดช่วง log และสร้าง PDF แม้ axios ซ่อนตอน request จบ แล้วปิดเมื่อเสร็จ', async () => {
    const { ctx, createPrintLog } = makeCtx()
    createPrintLog.mockImplementation(async () => { loading.isLoading = false })
    let whileGenerating
    generateInvoicePDF.mockImplementationOnce(async () => { whileGenerating = loading.isLoading })
    await confirmPrint(ctx)
    expect(whileGenerating).toBe(true)
    expect(loading.isLoading).toBe(false)
  })

  it('log สำเร็จแต่สร้าง PDF ล้ม: บอกว่าบันทึกประวัติแล้ว ไม่ปิด drawer ปิด loading ปลด guard', async () => {
    const { ctx, createPrintLog } = makeCtx()
    generateInvoicePDF.mockRejectedValueOnce(new Error('pdf boom'))
    await expect(confirmPrint(ctx)).resolves.toBe(false)
    expect(createPrintLog).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledWith('view.sale.invoiceDetail.error.pdfFailedAfterLog', 'view.sale.invoiceDetail.error.cannotCreatePDF')
    expect(ctx.showConfirmPrintModal).toBe(true)
    expect(ctx.printHistoryVersion).toBe(1)
    expect(loading.isLoading).toBe(false)
    expect(ctx.isPrintingA4).toBe(false)
  })

  it('กดซ้ำระหว่างรอ: log ครั้งเดียว PDF ครั้งเดียว', async () => {
    const { ctx, createPrintLog } = makeCtx()
    const first = confirmPrint(ctx)
    const second = confirmPrint(ctx)
    await Promise.all([first, second])
    expect(createPrintLog).toHaveBeenCalledTimes(1)
    expect(generateInvoicePDF).toHaveBeenCalledTimes(1)
  })

  it('กระดาษผ่าน bridge: พิมพ์ก่อนแล้วจึง log เหมือนเดิม', async () => {
    const { ctx, createPrintLog } = makeCtx()
    await confirmPrint(ctx, { ...a4PrintData, paperSize: 'bill' })
    expect(printGeneric.mock.invocationCallOrder[0]).toBeLessThan(createPrintLog.mock.invocationCallOrder[0])
    expect(createPrintLog.mock.calls[0]).toHaveLength(1)
    expect(createPrintLog.mock.calls[0][0].paperType).toBe('bill')
    expect(generateInvoicePDF).not.toHaveBeenCalled()
  })

  it.each([[true, 1], [false, 0]])('ดาวน์โหลดจากตัวอย่าง: ออกใบได้=%s ปิดตัวอย่าง %s ครั้ง', async (issued, closes) => {
    const ctx = {
      previewSource: 'invoice',
      lastPreviewPrintData: a4PrintData,
      handleConfirmPrint: vi.fn().mockResolvedValue(issued),
      closePreviewModal: vi.fn()
    }
    await InvoiceDetailView.methods.handlePreviewDownload.call(ctx)
    expect(ctx.closePreviewModal).toHaveBeenCalledTimes(closes)
  })
})

describe('invoice-detail PDF เวอร์ชัน', () => {
  it.each(['handlePreviewVersion', 'printVersion'])('%s: เปิดแบบมีลายน้ำ ไม่ดาวน์โหลด ไม่ log', async (entry) => {
    generateInvoicePDF.mockClear()
    const { ctx, createPrintLog } = makeCtx()
    const version = { versionNumber: 2, items: [] }
    ctx.generateVersionPDF = InvoiceDetailView.methods.generateVersionPDF
    ctx.invoiceStore.fetchGetVersion = vi.fn().mockResolvedValue({ data: JSON.stringify(version) })
    await InvoiceDetailView.methods[entry].call(ctx, version)
    await vi.waitFor(() => expect(generateInvoicePDF).toHaveBeenCalledTimes(1))
    expect(generateInvoicePDF.mock.calls[0][1]).toMatchObject({ download: false, open: true, watermark: true })
    expect(createPrintLog).not.toHaveBeenCalled()
  })
})
