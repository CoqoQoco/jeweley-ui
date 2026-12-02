import { printCard } from '@/services/api/print-bridge-service.js'

// bridge รับสูงสุด 20 ภาพต่อคำขอ
export const CARD_BATCH_SIZE = 20

// ส่งทีละชุดตามลำดับ — ล้มกลางทางโยน error ที่มี printed = จำนวนใบที่ส่งสำเร็จแล้ว
export async function printCardsInBatches(printerName, images) {
  let printed = 0
  for (let i = 0; i < images.length; i += CARD_BATCH_SIZE) {
    const batch = images.slice(i, i + CARD_BATCH_SIZE)
    try {
      await printCard({ printerName, images: batch })
    } catch (err) {
      err.printed = printed
      throw err
    }
    printed += batch.length
  }
  return printed
}
