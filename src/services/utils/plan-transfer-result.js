import escape from 'lodash/escape'
import { warning } from '@/services/alert/sweetAlerts.js'

const KEY = 'view.production.planTracking.transferResult'

// คืน { title, html } ของกล่องแจ้งใบที่โอนไม่สำเร็จ แยกหัวข้อตามว่ามีใบที่โอนได้หรือไม่
export function buildTransferWarning(errors, successCount, t) {
  const count = errors.length
  const title = successCount
    ? t(`${KEY}.partialTitle`, { success: successCount, failed: count })
    : t(`${KEY}.failedTitle`)
  const lines = errors.map(
    (item) => `<div>• ${escape(`${item.wo}-${item.woNumber} : ${item.message}`)}</div>`
  )
  const html = [
    '<div class="text-left">',
    `<div>${t(`${KEY}.${successCount ? 'partialNote' : 'failedNote'}`)}</div>`,
    `<div class="mt-3"><strong>${t(`${KEY}.failedHeading`, { count })}</strong></div>`,
    ...lines,
    '</div>'
  ].join('')

  return { title, html }
}

// resolve เมื่อผู้ใช้ปิดกล่อง
export function showTransferWarning(errors, successCount, t) {
  const { title, html } = buildTransferWarning(errors, successCount, t)
  return new Promise((resolve) => warning(html, title, resolve))
}

// โอนแล้วแต่ออกเอกสารไม่ได้: บอกเลขที่ใช้ตามหารายการต่อ
export function showExportFailedWarning({ transferNumber, receiptNumbers = [] }, t) {
  const lines = [t(`${KEY}.exportFailedNote`)]
  if (transferNumber) {
    lines.push(t(`${KEY}.transferNumber`, { number: escape(transferNumber) }))
  }
  if (receiptNumbers.length) {
    // API จองเลขใบรับเป็นช่วงต่อเนื่อง บอกแค่หัวกับท้าย
    const first = escape(receiptNumbers[0])
    const last = escape(receiptNumbers[receiptNumbers.length - 1])
    lines.push(
      first === last
        ? t(`${KEY}.receiptNumber`, { number: first })
        : t(`${KEY}.receiptRange`, { first, last })
    )
  }
  lines.push(t(`${KEY}.exportFailedHint`))

  warning(lines.map((line) => `<div>${line}</div>`).join(''), t(`${KEY}.exportFailedTitle`))
}
