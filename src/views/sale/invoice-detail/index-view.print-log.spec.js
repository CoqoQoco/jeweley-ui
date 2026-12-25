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
vi.mock('@/services/alert/sweetAlerts.js', () => ({
  error: vi.fn(), success: vi.fn(), warning: vi.fn(), confirm: vi.fn()
}))

import InvoiceDetailView from './index-view.vue'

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
      showClientRejection: vi.fn()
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
