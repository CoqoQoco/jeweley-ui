import { checkBridgeHealth, getBridgeConfig, getPrinterState } from '@/services/api/print-bridge-service.js'

// เช็กก่อนบันทึกประวัติ (createPrintLog) — ถ้าพิมพ์ไม่ได้ต้องไม่นับว่าออกใบรับประกันแล้ว
// คืน { ok:true } หรือ { ok:false, reason } เมื่อ reason = noPrinter | bridgeDown | updateBridge | notFound | offline | paused | error
// bridge เก่า (ไม่มี /config หรือ version < 2.4) → updateBridge ก่อนบันทึกประวัติ · getPrinterState = null ถือว่าผ่าน
export const MIN_CARD_BRIDGE_VERSION = [2, 4]

// เทียบเลข major.minor เป็นตัวเลข (ไม่เทียบสตริง — "2.10" ต้องใหม่กว่า "2.4")
export function isBridgeVersionSupported(version) {
  const nums = String(version || '').match(/\d+/g)
  if (!nums) return false
  const [major, minor = 0] = nums.map(Number)
  const [minMajor, minMinor] = MIN_CARD_BRIDGE_VERSION
  return major > minMajor || (major === minMajor && minor >= minMinor)
}

export async function checkCardPrinterReady(printerName) {
  if (!printerName) return { ok: false, reason: 'noPrinter' }

  const healthy = await checkBridgeHealth()
  if (!healthy) return { ok: false, reason: 'bridgeDown' }

  const config = await getBridgeConfig()
  if (!config || !isBridgeVersionSupported(config.version)) return { ok: false, reason: 'updateBridge' }

  const state = await getPrinterState(printerName)
  if (state) {
    if (state.found === false) return { ok: false, reason: 'notFound' }
    if (state.offline) return { ok: false, reason: 'offline' }
    if (state.paused) return { ok: false, reason: 'paused' }
    if (state.error) return { ok: false, reason: 'error' }
  }
  return { ok: true }
}
