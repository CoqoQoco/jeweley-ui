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
