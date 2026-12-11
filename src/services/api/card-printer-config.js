import { storage } from '@/services/storage.js'

export const CARD_PRINTER_STORAGE_KEY = 'print-bridge-printer-card'
export const GUARANTEE_OUTPUT_MODE_STORAGE_KEY = 'print-bridge-guarantee-output-mode'

export const GUARANTEE_OUTPUT_MODES = { A4: 'a4', CARD: 'card', CARD_PDF: 'card-pdf' }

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

const VALID_OUTPUT_MODES = [GUARANTEE_OUTPUT_MODES.CARD, GUARANTEE_OUTPUT_MODES.CARD_PDF]

function normalizeOutputMode(mode) {
  return VALID_OUTPUT_MODES.includes(mode) ? mode : GUARANTEE_OUTPUT_MODES.CARD_PDF
}

// ค่าเริ่มต้น = PDF ขนาดบัตร — ค่า a4 เดิมที่เก็บไว้/ค่าที่ไม่รู้จักก็ fallback เป็น card-pdf
export function getGuaranteeOutputMode() {
  return normalizeOutputMode(storage.getItem(GUARANTEE_OUTPUT_MODE_STORAGE_KEY, GUARANTEE_OUTPUT_MODES.CARD_PDF))
}

export function setGuaranteeOutputMode(mode) {
  storage.setItem(GUARANTEE_OUTPUT_MODE_STORAGE_KEY, normalizeOutputMode(mode))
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
