import { PDF_FONT, PDF_COLORS } from '@/services/helper/pdf/shared/pdf-theme.js'

export const PREVIEW_WATERMARK_TEXT = 'ตัวอย่าง'

export function createPreviewWatermark() {
  return {
    text: PREVIEW_WATERMARK_TEXT,
    font: PDF_FONT,
    bold: true,
    color: PDF_COLORS.darkGray,
    opacity: 0.45,
    angle: -30
  }
}
