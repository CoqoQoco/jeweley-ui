import { PhotoSheetPdfBuilder, toPhotoSheetItems, DEFAULT_PER_PAGE, computeImageMaxPx } from '@/services/helper/pdf/photo-sheet/photo-sheet-pdf-builder.js'
import { prepareItemImages } from '@/services/helper/pdf/shared/pdf-images.js'

const IMAGE_BATCH_SIZE = 15

/**
 * สร้าง PDF ใบรูปอย่างเดียว แล้วเปิดในแท็บใหม่
 * @param {Object} options
 * @param {String} options.docNo - เลขที่หัวกระดาษ
 * @param {Array} options.items - รายการสินค้าของเอกสาร (เรียงตามที่แสดง)
 * @param {Number} [options.perPage] - จำนวนรูปต่อหน้า (12/16/20/30/42)
 * @param {String} [options.captionMode] - 'mold' | 'fair'
 * @param {(loaded:number, total:number) => void} [options.onProgress]
 */
export async function generatePhotoSheetPdf({ docNo, items, perPage = DEFAULT_PER_PAGE, captionMode = 'mold', onProgress }) {
  const photoItems = toPhotoSheetItems(items, { seqFromItemNo: captionMode === 'fair' })
  await prepareItemImages(photoItems, { batchSize: IMAGE_BATCH_SIZE, resize: true, resizeMaxWidth: computeImageMaxPx(perPage, captionMode), onProgress })
  const pdf = new PhotoSheetPdfBuilder({ docNo, items: photoItems, perPage, captionMode }).generatePDF()
  pdf.open()
}
