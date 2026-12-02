import { storage } from '@/services/storage.js'

export const CARD_PRINTER_STORAGE_KEY = 'print-bridge-printer-card'
export const GUARANTEE_OUTPUT_MODE_STORAGE_KEY = 'print-bridge-guarantee-output-mode'

export const GUARANTEE_OUTPUT_MODES = { A4: 'a4', CARD: 'card' }

export function getCardPrinterName() {
  return storage.getItem(CARD_PRINTER_STORAGE_KEY, '') || ''
}

export function setCardPrinterName(name) {
  if (name) {
    storage.setItem(CARD_PRINTER_STORAGE_KEY, name)
  } else {
    storage.removeItem(CARD_PRINTER_STORAGE_KEY)
  }
}

// ค่าเริ่มต้น = A4 (พฤติกรรมเดิม) — ค่าที่ไม่รู้จักก็ fallback เป็น A4
export function getGuaranteeOutputMode() {
  const raw = storage.getItem(GUARANTEE_OUTPUT_MODE_STORAGE_KEY, GUARANTEE_OUTPUT_MODES.A4)
  return raw === GUARANTEE_OUTPUT_MODES.CARD ? GUARANTEE_OUTPUT_MODES.CARD : GUARANTEE_OUTPUT_MODES.A4
}

export function setGuaranteeOutputMode(mode) {
  storage.setItem(
    GUARANTEE_OUTPUT_MODE_STORAGE_KEY,
    mode === GUARANTEE_OUTPUT_MODES.CARD ? GUARANTEE_OUTPUT_MODES.CARD : GUARANTEE_OUTPUT_MODES.A4
  )
}

export const GOODS_SPECIFY_STYLE_STORAGE_KEY = 'guarantee-goods-specify-style'
const GOODS_SPECIFY_STYLES_LIST = ['short', 'withGems', 'raw']

export function getGoodsSpecifyStyle() {
  const raw = storage.getItem(GOODS_SPECIFY_STYLE_STORAGE_KEY, 'short')
  return GOODS_SPECIFY_STYLES_LIST.includes(raw) ? raw : 'short'
}

export function setGoodsSpecifyStyle(style) {
  storage.setItem(GOODS_SPECIFY_STYLE_STORAGE_KEY, GOODS_SPECIFY_STYLES_LIST.includes(style) ? style : 'short')
}
