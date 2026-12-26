import { PDF_FONT, PDF_COLORS } from '@/services/helper/pdf/shared/pdf-theme.js'

export const PREVIEW_WATERMARK_TEXT = 'ตัวอย่าง'

// ใบแจ้งหนี้ (standard / summary / continuous A4) จางกว่าค่าปกติ ให้ยอดบนแถบสียังอ่านออก
export const INVOICE_WATERMARK_OPACITY = 0.2

export function createPreviewWatermark({ opacity = 0.45 } = {}) {
  return {
    text: PREVIEW_WATERMARK_TEXT,
    font: PDF_FONT,
    bold: true,
    color: PDF_COLORS.darkGray,
    opacity,
    angle: -30
  }
}
