// โมดูลสร้าง ZPL ล้วน (pure) — ห้าม import อะไรทั้งสิ้น (ไม่มี @/, pinia, axios)
// ต้อง import ตรงจาก node script ธรรมดาได้ เพื่อใช้เรนเดอร์ตรวจ layout นอกเว็บ

// ─────────────────────────────────────────────────────────────
// GT800: ป้าย 75×13 มม. = 600×104 dots ที่ 203 dpi
// หางป้ายซ้าย x≈0–250 · หัวป้ายสีขาว x≈250–596 · แถบส้มด้านบนหัวป้าย y<30
// ค่าทั้งหมดด้านล่างเป็นพิกัดฐานที่ 203 dpi — generateGt800ZPL* จะคูณ dpiScale ให้เอง
// ปรับจูนได้ที่เดียว — แก้ constants เหล่านี้พอ
// ─────────────────────────────────────────────────────────────

const GT800_LABEL_HEIGHT = 104

const GT800_MADE_IN_X = 25
const GT800_MADE_IN_Y = 50
const GT800_MADE_IN_FONT = [17, 17]

// แท็บ original — ชื่อสินค้า + บาร์โค้ด + เลขที่ผลิต-ราคา + บรรทัดทอง
// พิกัดชุดนี้เหมือนแท็บ original-qr ทุกจุด (verify กับกระดาษจริงแล้ว) — พับครึ่งป้ายที่ x≈425
// ฝั่งซ้าย (ชื่อ/บาร์โค้ด/เลขที่ผลิต/ทอง) ต้องจบก่อน x≈420 พลอยอยู่ฝั่งขวาที่ GT800_GEM_X
const GT800_O_NAME_X = 256
const GT800_O_NAME_Y = 31
const GT800_O_NAME_FONT = [16, 16]
const GT800_O_NAME_REF_FONT = 14 // ฟอนต์อ้างอิงที่ GT800_O_NAME_CHAR_W วัดมา (ไม่เปลี่ยนตาม GT800_O_NAME_FONT)
const GT800_O_NAME_CHAR_W = 7.2 // dot ต่อตัวอักษรที่ฟอนต์ GT800_O_NAME_REF_FONT ใช้ย่อฟอนต์อัตโนมัติเมื่อชื่อยาวเกินพื้นที่
const GT800_O_NAME_MIN_FONT = 10
const GT800_O_NAME_RIGHT_LIMIT = 420 // ขอบขวาสุดของฝั่งซ้าย (ต้องจบก่อนแนวพับ x≈425)

const GT800_O_BARCODE_X = 262
const GT800_O_BARCODE_Y = 47
const GT800_O_BARCODE_MODULE = 1
const GT800_O_BARCODE_RATIO = '3.0:1'
const GT800_O_BARCODE_HEIGHT = 18

const GT800_O_CODE_LINE_X = 256
const GT800_O_CODE_LINE_Y = 68

const GT800_O_GOLD_LINE_X = 256
const GT800_O_GOLD_LINE_Y = 86
const GT800_O_GOLD_LINE_FONT = [16, 16] // ไม่มี goldType นำหน้าอีกแล้ว (ชื่อสินค้ามีกะรัตอยู่ในตัวแล้ว)

// สัญลักษณ์หมายเหตุ (remark) แท็บ original — เลือกจากรายการตายตัวเท่านั้น (แทนการวาดปากกา) ไม่ใส่ในบาร์โค้ด
// kind: text = ตัวอักษร ASCII ด้วย ^A0 · circle/square = วาดด้วยกราฟิก ZPL (filled = thickness เท่าขนาด)
const GT800_O_REMARK_SIZE = 14 // ขนาด (dot) ของสัญลักษณ์ทุกแบบ ใช้เช็คที่ว่างด้วย — 14 เพื่อไม่ชนบาร์โค้ดที่ y=47 เมื่อวางบนแถวชื่อ (y31+14=45)
const GT800_O_REMARK_TEXT_FONT = 16
const GT800_O_REMARK_OUTLINE_THICKNESS = 2
const GT800_O_REMARK_GAP = 10 // ระยะห่างจากท้ายชื่อสินค้า/บรรทัดทองถึงสัญลักษณ์
const GT800_O_GOLD_LINE_CHAR_W = 7.1 // dot ต่อตัวอักษรของบรรทัดทอง (ฟอนต์ 16)

// เลขลำดับชิ้น (เช่น 3/6) แท็บ original — ตัวเลือก ค่าเริ่มต้นไม่พิมพ์ · วางท้ายบรรทัดทองก่อน ไม่พอใช้ท้ายบรรทัดรหัส/ราคา ไม่พอทั้งคู่ไม่พิมพ์
const GT800_O_UNIT_MARK_FONT = 16
const GT800_O_UNIT_MARK_CHAR_W = 7.1 // dot ต่อตัวอักษรที่ฟอนต์ 16
const GT800_O_UNIT_MARK_GAP = 12
const GT800_O_CODE_LINE_CHAR_W = 9.5 // ประมาณแบบระมัดระวังที่ฟอนต์ 18 (ROOMY)

export const REMARK_SYMBOL_NONE = 'none'
const REMARK_SYMBOLS_TABLE = {
  star: { kind: 'text', text: '*', preview: '*' },
  hash: { kind: 'text', text: '#', preview: '#' },
  plus: { kind: 'text', text: '+', preview: '+' },
  at: { kind: 'text', text: '@', preview: '@' },
  'circle-filled': { kind: 'circle', filled: true, preview: '●' },
  'circle-outline': { kind: 'circle', filled: false, preview: '○' },
  'square-filled': { kind: 'square', filled: true, preview: '■' },
  'square-outline': { kind: 'square', filled: false, preview: '□' }
}
export const REMARK_SYMBOLS = Object.keys(REMARK_SYMBOLS_TABLE)

export function isKnownRemarkSymbol(key) {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(REMARK_SYMBOLS_TABLE, key)
}

export function getRemarkPreviewChar(key) {
  return isKnownRemarkSymbol(key) ? REMARK_SYMBOLS_TABLE[key].preview : ''
}

// ZPL ของสัญลักษณ์ที่พิกัด (x, y) ฐาน 203 dpi — คูณ dpiScale ด้วย s() · key ไม่รู้จัก/ว่าง → ''
export function buildRemarkSymbolZpl(key, x, y, dpiScale = 1) {
  if (!isKnownRemarkSymbol(key)) return ''
  const s = (n) => Math.round(n * dpiScale)
  const def = REMARK_SYMBOLS_TABLE[key]
  const size = s(GT800_O_REMARK_SIZE)
  const thickness = def.filled ? size : s(GT800_O_REMARK_OUTLINE_THICKNESS)
  const origin = `^FO${s(x)},${s(y)}`
  if (def.kind === 'text') {
    const font = s(GT800_O_REMARK_TEXT_FONT)
    return `${origin}^A0N,${font},${font}^FD${def.text}^FS`
  }
  if (def.kind === 'circle') return `${origin}^GC${size},${thickness},B^FS`
  return `${origin}^GB${size},${size},${thickness}^FS`
}

const GT800_GEM_X = 428// คอลัมน์พลอยฝั่งขวาของแนวพับ (ฝั่งซ้ายจบ x≈420, พับ x≈425) คงที่ทุก level — ที่ว่างถึงขอบขวา 594 = 166 dots
// ฟอนต์พลอย GT800 (original + แนวตั้ง) สูง/กว้างแยกกันได้ ใช้ขนาดเดียวทุกแถวในป้าย
const GT800_GEM_FONT = 16 // ขนาดมาตรฐาน (ตรงกับข้อความอื่นบนป้าย) ระยะบรรทัด = ขนาดฟอนต์
const GT800_O_GEM_MAX_STACK_HEIGHT = 73 // พื้นที่ซ้อนแถวพลอยตั้งแต่ GEM_START_Y (y31 → y104 ขอบล่างป้าย) 5 แถวขึ้นไปจะลดความสูงให้พอดี (ใช้ทั้ง original และแนวตั้ง)
const GT800_GEM_PAIR_THRESHOLD = 5 // พลอยตั้งแต่ 5 รายการขึ้นไปจับคู่ 2 รายการต่อแถว
const GT800_GEM_PAIR_SEPARATOR = '  '
const GT800_O_GEM_MIN_HEIGHT = 8

// template แนวตั้ง (4 แท็บราคา)
const GT800_V_NAME_X = 256
const GT800_V_NAME_Y = 31

const GT800_V_GOLD_X = 256
const GT800_V_GOLD_Y = 46
const GT800_V_GOLD_FONT = [16, 16]

const GT800_V_BARCODE_X = 256 // ชิดซ้าย 6 dots เพื่อให้รหัส 12 ตัวจบก่อนแนวพับ x≈425
const GT800_V_BARCODE_Y = 61
const GT800_V_BARCODE_MODULE = 1
const GT800_V_BARCODE_RATIO = '3.0:1'
const GT800_V_BARCODE_HEIGHT = 18

const GT800_V_CODE_LINE_X = 256
const GT800_V_CODE_LINE_Y = 83
const GT800_V_CODE_LINE_FONT = [17, 17]
const GT800_V_CODE_LINE_CHAR_W = 8.9 // dot ต่อตัวอักษรที่ฟอนต์ 17
const GT800_V_GOLD_CHAR_W = 7.1 // dot ต่อตัวอักษรที่ฟอนต์ 16
const GT800_V_MIN_FONT = 10

// คอลัมน์พลอย — เลือก 2 ระดับอัตโนมัติตามความยาวบาร์โค้ด/ข้อความ
const GEM_START_Y = 31
// ใช้เลือกฟอนต์บรรทัดรหัส/ราคาของแท็บ original เท่านั้น (คอลัมน์พลอยคงที่ที่ GT800_GEM_X ทุกแท็บ)
const GEM_LEVELS = {
  ROOMY: { name: 'ROOMY', priceFontHorizontal: [18, 18] },
  TIGHT: { name: 'TIGHT', priceFontHorizontal: [17, 15] }
}

// เกณฑ์เลือก ROOMY/TIGHT (ปรับได้ที่เดียว)
const GT800_BARCODE_CHAR_EXTRA = 3
const GT800_BARCODE_CHAR_WIDTH = 11
const GT800_BARCODE_END_PAD = 2
const GT800_ROOMY_LINE_COUNT_THRESHOLD = 3
const GT800_ROOMY_LINE_MAX_LEN = 20
const GT800_ROOMY_GEM_MAX_LEN = 21
const GT800_GEM_RIGHT_EDGE = 594 // ขอบขวาสุดที่ข้อความพลอยยังไม่ถูกตัด (หัวป้ายสีขาวจบที่ x≈596)
const GT800_GEM_CHAR_W_RATIO = 0.46 // dot ต่อ 1 หน่วยความกว้างฟอนต์ (วัดจากภาพ Labelary) ใช้ย่อความกว้างอัตโนมัติเมื่อบรรทัดพลอยยาว
const GT800_GEM_MIN_FONT = 9 // ขนาดต่ำสุดเมื่อย่อเพราะบรรทัดยาว (ไม่ต่ำกว่าขนาดที่ได้จากจำนวนบรรทัด)

// แท็บ original-qr — บล็อกข้อความชิดซ้าย 4 บรรทัด (ไม่มีพลอย) + QR วางกลางพื้นที่ว่างด้านขวาของบล็อก
const GT800_QR_NAME_X = 256
const GT800_QR_NAME_Y = 31
const GT800_QR_NAME_FONT = [16, 16]

const GT800_QR_BARCODE_X = 262
const GT800_QR_BARCODE_Y = 47
const GT800_QR_BARCODE_MODULE = 1
const GT800_QR_BARCODE_RATIO = '3.0:1'
const GT800_QR_BARCODE_HEIGHT = 18 // สูงเท่า template แนวตั้ง

const GT800_QR_CODE_LINE_X = 256
const GT800_QR_CODE_LINE_Y = 68
const GT800_QR_CODE_LINE_FONT = [17, 17]

const GT800_QR_GOLD_LINE_X = 256
const GT800_QR_GOLD_LINE_Y = 86
const GT800_QR_GOLD_LINE_FONT = [16, 16] // ไม่มี goldType (18K) นำหน้าเหมือน template อื่น

// ประมาณความกว้างข้อความแต่ละบรรทัด (dot ต่อตัวอักษร ที่ dpiScale=1) แบบระมัดระวัง เพื่อหาขอบขวาสุดของบล็อกข้อความ (blockRight)
const GT800_QR_NAME_CHAR_W = 8.2
const GT800_QR_BARCODE_CHAR_W = 11 // ความกว้าง Code128 subset B โดยประมาณที่ module 1 คือ 11n+35 modules
const GT800_QR_BARCODE_QUIET = 35
const GT800_QR_CODE_LINE_CHAR_W = 8.9
const GT800_QR_GOLD_LINE_CHAR_W = 7.1

const GT800_QR_MIN_GAP = 10 // ระยะห่างขั้นต่ำจากท้ายบล็อกข้อความถึง QR
const GT800_QR_RIGHT_EDGE = 594 // ขอบขวาสุดที่ยังใช้ได้ของหัวป้ายสีขาว (เผื่อขอบเล็กน้อยจาก x≈596)
const GT800_QR_X = 534 // เพดานบนของ qrX (กันชนขอบเมื่อบล็อกข้อความสั้นมาก)
// ^FO นี้คือจุดเริ่ม (ค่าที่ใส่ใน ^FO จริง) แต่ Labelary เรนเดอร์ ^BQ เยื้องลงจากจุด ^FO เองราว 20 dot
// ทำให้ QR จริงไปอยู่ที่ y≈33 ซึ่งอยู่ในแถบใช้งานได้ y 30–103 (พ้นแถบส้มพิมพ์ล่วงหน้าที่ y<30) — ค่านี้ verify กับเครื่องพิมพ์จริงแล้ว
const GT800_QR_Y = 13
const GT800_QR_MAX_DOTS = 73 // ขนาดด้านยาวสุดของ QR ที่ยังพอดีกับแถบ

// ความจุ byte mode ECC L ต่อเวอร์ชัน QR — ใช้ประมาณเวอร์ชันจากความยาว URL
const QR_BYTE_CAPACITY = [
  { version: 1, capacity: 17 },
  { version: 2, capacity: 32 },
  { version: 3, capacity: 53 },
  { version: 4, capacity: 78 },
  { version: 5, capacity: 106 },
  { version: 6, capacity: 134 }
]

// ─────────────────────────────────────────────────────────────
// helpers
// ─────────────────────────────────────────────────────────────

// เลขที่ผลิตเก่าก่อนเสมอ ไม่งั้นใช้เลขสินค้า — ตัดขีดออกเพื่อให้ป้ายสั้น (ข้อมูลในระบบไม่เปลี่ยน)
export function resolveLabelCode(formValue) {
  const origin = typeof formValue?.stockNumberOrigin === 'string' ? formValue.stockNumberOrigin.trim() : ''
  if (origin) return origin
  return (formValue?.stockNumber || '').replace(/-/g, '')
}

// GT800 เท่านั้น — แทรกเว้นวรรคให้อ่านง่าย โดยไม่แตะข้อมูลจริงในระบบ ห้ามแตะเกรด (VS1, VVS2, SI1, G,VS1 ฯลฯ)
export function formatGemText(text) {
  if (!text) return text || ''
  let result = text
  result = result.replace(/([A-Za-z])(\d+\.\d+)/g, '$1 $2')
  result = result.replace(/(\d)(ct\.?)/gi, '$1 $2')
  return result
}

// ราคาบนป้ายบาร์โค้ดสินค้า — จำนวนเต็มล้วน ไม่มี comma ไม่มีทศนิยม (ตัดสตางค์ทิ้ง ไม่ปัดเศษ)
// แล้วตัดหลักสุดท้ายทิ้งและแทนด้วย R (เช่น 23000 → 2300R, 3050 → 305R)
// value <= 0 / null / undefined → '' (ไม่มีราคา)
export function formatLabelPrice(value) {
  const num = Number(value)
  if (value == null || !Number.isFinite(num) || num <= 0) return ''
  return `${String(Math.trunc(num)).slice(0, -1)}R`
}

// ─────────────────────────────────────────────────────────────
// Legacy (เครื่องเดิม, Zebra Print Service) — คัดลอกจาก 7048e5a^ ตรงตัวอักษร
// ห้ามแก้ตัวเลข/บั๊กเดิม (^F450 ตก O, เลขนำศูนย์ ^FO250,090 / ^FO025,050) เครื่องเดิมพิมพ์ถูกด้วยค่าชุดนี้
// ข้อยกเว้น 2 จุด: (1) ทุกจุดที่ใช้ formValue.stockNumber เปลี่ยนเป็น resolveLabelCode(formValue)
// (2) ข้อความราคาเปลี่ยนจากรูปแบบ th-TH ทศนิยม 2 ตำแหน่ง เป็น formatLabelPrice (จำนวนเต็ม ตัดหลักสุดท้ายแทนด้วย R)
// ─────────────────────────────────────────────────────────────

export function generateLegacyZPL(formValue) {
  const code = resolveLabelCode(formValue)

  // เริ่มต้น ZPL
  let zpl = '^XA^LL200^MD25^LT40^XZ'
  zpl += '^XA'

  // บาร์โค้ด
  zpl += `^FO248,35^BY1,3.0:1,25^BCN,Y,N,N^FD${code}^FS`

  // เลขที่ผลิต - ราคาขาย (เมื่อมีค่า)
  const salePriceText = formValue.hidePrice ? '' : formatLabelPrice(formValue.salePrice)
  const stockNumberLine = [code, salePriceText].filter(Boolean).join(' - ')
  zpl += `^FO248,65^A0N,20,18^FD${stockNumberLine}^FS`

  // gold and size
  zpl += `^FO250,090^A0N,14,16,B^FD${formValue.gold || ''} ${formValue.size || ''}^FS`

  // made in
  zpl += `^FO025,050^A0N,15,15,B^FD${formValue.madeIn || ''}^FS`

  // gold type
  zpl += `^FO420,045^A0N,14,16,B^FD${formValue.goldType || ''}^FS`

  // รายการอัญมณี
  if (Array.isArray(formValue.gems)) {
    let yPos = 15
    formValue.gems.forEach((gem) => {
      if (gem) {
        zpl += `^F450,${yPos}^A0N,14,16,B^FD${gem}^FS`
        yPos += 15
      }
    })
  }

  // จบ ZPL
  zpl += '^XZ'

  return zpl
}

export function generateLegacyZPLVertical(formValue) {
  const code = resolveLabelCode(formValue)

  // ใช้ label ขนาดเดิม เพิ่ม price row จึงสูงขึ้นเล็กน้อย
  const hasPrice = !formValue.hidePrice && formValue.price != null && formValue.price > 0
  const labelHeight = hasPrice ? 220 : 200

  let zpl = `^XA^LL${labelHeight}^MD25^LT40^XZ`
  zpl += '^XA'

  // made in (ซ้าย เหมือน horizontal)
  zpl += `^FO025,050^A0N,15,15,B^FD${formValue.madeIn || ''}^FS`

  // productNameEn แทน mold (ไม่มี goldType ข้างๆ)
  zpl += `^FO252,10^A0N,20,18^FD${formValue.productNameEn || ''}^FS`

  // gold + size เหนือ barcode
  const sizeText = formValue.size ? ` #${formValue.size}` : ''
  zpl += `^FO250,030^A0N,14,16,B^FD${formValue.gold || ''}${sizeText}^FS`

  // barcode (ไม่มี stockNumber ใต้)
  zpl += `^FO248,048^BY1,3.0:1,25^BCN,Y,N,N^FD${code}^FS`

  // productNumber - price ไม่รวม gold
  const priceText = hasPrice ? formatLabelPrice(formValue.price) : ''
  const priceLine = [formValue.productNumber, priceText].filter(Boolean).join(' - ')
  if (priceLine) {
    zpl += `^FO250,100^A0N,14,16,B^FD${priceLine}^FS`
  }

  // gems (ขวา เหมือน horizontal)
  if (Array.isArray(formValue.gems)) {
    let yPos = 15
    formValue.gems.forEach((gem) => {
      if (gem) {
        zpl += `^FO450,${yPos}^A0N,14,16,B^FD${gem}^FS`
        yPos += 15
      }
    })
  }

  zpl += '^XZ'

  return zpl
}

// ─────────────────────────────────────────────────────────────
// GT800 — layout ใหม่
// ─────────────────────────────────────────────────────────────

// ชื่อพลอย (อังกฤษ) → รหัส master (tbm_gem.code) เรียงชื่อยาวก่อน
const GT800_GEM_CODES = [
  ['Diamond CVD', 'DC'],
  ['Diamond', 'DI'],
  ['Brown Sapphire', 'BR'],
  ['Blue Sapphire', 'SB'],
  ['Fancy Sapphire', 'FS'],
  ['Green Sapphire', 'GS'],
  ['Orange Sapphire', 'OR'],
  ['Pink Sapphire', 'PS'],
  ['White Sapphire', 'WS'],
  ['Yellow Sapphire', 'YS'],
  ['Sapphire', 'SA'],
  ['Burmese Ruby', 'RU'],
  ['Songea Ruby', 'RU'],
  ['Ruby', 'RU'],
  ['Amethyst', 'AM'],
  ['Aquamarine', 'AQ'],
  ['Blue Topaz', 'BT'],
  ['White Topaz', 'WT'],
  ['Citrine', 'CI'],
  ['Emerald', 'EM'],
  ['Garnet', 'GA'],
  ['Peridot', 'PE'],
  ['Tanzanite', 'TZ'],
  ['Cubic Zirconia', 'CZ'],
  ['White Zircon', 'WZ'],
  ['Morganite', 'MO'],
  ['Onyx', 'ON'],
  ['Rose Quartz', 'RQ'],
  ['Smoky Quartz', 'SQ'],
  ['Moon Stone', 'MS'],
  ['White Pearl', 'WP'],
  ['Coral', 'CO']
]
  .sort((a, b) => b[0].length - a[0].length)
  .map(([name, code]) => ({ re: new RegExp(`(?<![A-Za-z])${name.replace(/ /g, '\\s+')}(?![A-Za-z])`, 'gi'), code }))

// ตารางชื่อจาก master (สร้างโดย buildGemLabelMeta) — ไม่มี = ใช้ตาราง hardcode
function getMasterNameIndex(meta) {
  const index = meta?.__names
  return index && index.re ? index : null
}

function normalizeGemName(name) {
  return String(name ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
}

function shortenCt(text) {
  return text.replace(/(\d)\s*ct\.?,?\s*/gi, (match, digit, offset, str) =>
    `${digit}ct${offset + match.length < str.length ? ' ' : ''}`
  )
}

// GT800 เท่านั้น — ย่อชื่อพลอยเป็นรหัส (master ถ้ามี meta, ไม่งั้นตาราง hardcode) + ย่อ "ct.," เป็น "ct" ไม่แตะเกรด (VS1, G,VS1, VVS2, SI1 ฯลฯ)
export function abbreviateGemText(text, meta) {
  if (!text) return text || ''
  let result = text
  const index = getMasterNameIndex(meta)
  if (index) {
    result = result.replace(index.re, (matched) => index.map.get(normalizeGemName(matched))?.label || matched)
  } else {
    GT800_GEM_CODES.forEach(({ re, code }) => {
      result = result.replace(re, code)
    })
  }
  result = shortenCt(result)
  return result.replace(/\s{2,}/g, ' ').trim()
}

export function formatGt800Gems(gems, meta, abbreviate = true) {
  if (hasGemMeta(meta)) return buildSortedGemEntries(gems, meta, abbreviate).map((entry) => entry.rawText)
  return (Array.isArray(gems) ? gems : [])
    .filter(Boolean)
    .map((gem) => (abbreviate ? abbreviateGemText(formatGemText(gem)) : formatGemText(gem)))
}

// พลอยตั้งแต่ 5 รายการขึ้นไปจับคู่ 2 รายการต่อแถว
function buildGt800GemRows(formattedGems) {
  if (formattedGems.length < GT800_GEM_PAIR_THRESHOLD) return formattedGems
  const rows = []
  for (let i = 0; i < formattedGems.length; i += 2) {
    rows.push(formattedGems.slice(i, i + 2).join(GT800_GEM_PAIR_SEPARATOR))
  }
  return rows
}

// ตำแหน่งท้ายบาร์โค้ด (ประมาณ) — ฝั่งซ้ายต้องจบก่อน GT800_O_NAME_RIGHT_LIMIT
function estimateGt800BarcodeEnd(code, startX) {
  return startX + (code.length + GT800_BARCODE_CHAR_EXTRA) * GT800_BARCODE_CHAR_WIDTH + GT800_BARCODE_END_PAD
}

function chooseGemLevel({ gems, checkLines, meta, abbreviate }) {
  const formattedGems = formatGt800Gems(gems, meta, abbreviate)

  const hasManyGemLines = formattedGems.length >= GT800_ROOMY_LINE_COUNT_THRESHOLD
  const linesFitLength =
    !hasManyGemLines || checkLines.every((line) => (line || '').length <= GT800_ROOMY_LINE_MAX_LEN)

  const longestGemLen = formattedGems.reduce((max, gem) => Math.max(max, gem.length), 0)
  const gemFitsLength = longestGemLen <= GT800_ROOMY_GEM_MAX_LEN

  const level = linesFitLength && gemFitsLength ? GEM_LEVELS.ROOMY : GEM_LEVELS.TIGHT

  return { level, formattedGems }
}

// ฟอนต์พลอย: สูง = min(16, floor(73/แถว)) ไม่ต่ำกว่า 8, กว้างย่อตามแถวที่ยาวสุดให้พอดีขอบขวา (ไม่ต่ำกว่า 9) สูง/กว้างไม่ต้องเท่ากัน
function computeGt800GemFont(rowCount, longestLen, x) {
  const height = Math.max(
    GT800_O_GEM_MIN_HEIGHT,
    Math.min(GT800_GEM_FONT, Math.floor(GT800_O_GEM_MAX_STACK_HEIGHT / Math.max(1, rowCount)))
  )
  const budget = GT800_GEM_RIGHT_EDGE - x
  const byWidth = Math.floor(budget / (Math.max(1, longestLen) * GT800_GEM_CHAR_W_RATIO))
  const width = Math.min(GT800_GEM_FONT, Math.max(GT800_GEM_MIN_FONT, byWidth))
  return { font: [height, width], lineHeight: height }
}

function longestLength(lines) {
  return lines.reduce((max, line) => Math.max(max, line.length), 0)
}

// ย่อฟอนต์ข้อความฝั่งซ้ายอัตโนมัติ (สี่เหลี่ยมจัตุรัส) ถ้ากว้างเกินพื้นที่ก่อนแนวพับ x≈420
// charW = dot ต่อตัวอักษรที่ฟอนต์ refFont
function fitGt800LeftFont({ text, x, baseFont, charW, refFont, minFont }) {
  const budget = GT800_O_NAME_RIGHT_LIMIT - x
  const estWidth = text.length * charW * (baseFont[0] / refFont)
  if (estWidth <= budget) return baseFont
  const size = Math.max(minFont, Math.floor((refFont * budget) / (text.length * charW)))
  return [size, size]
}

function computeGt800NameFont(name) {
  return fitGt800LeftFont({
    text: name,
    x: GT800_O_NAME_X,
    baseFont: GT800_O_NAME_FONT,
    charW: GT800_O_NAME_CHAR_W,
    refFont: GT800_O_NAME_REF_FONT,
    minFont: GT800_O_NAME_MIN_FONT
  })
}

// ไซซ์บนบรรทัดทอง (แท็บ original) — ตัดช่องว่าง, ว่างหรือมีแค่ # ตัดทิ้ง, ไม่ขึ้นต้นด้วย # ให้เติมให้
// export ไว้ให้ preview บนจอ (barcode-demo-view.vue) ใช้ logic เดียวกับ ZPL จริง ไม่ต้องเขียนซ้ำ
export function normalizeGt800Size(size) {
  const trimmed = (size || '').trim()
  if (!trimmed || trimmed === '#') return ''
  return trimmed.startsWith('#') ? trimmed : `#${trimmed}`
}

// ตำแหน่งสัญลักษณ์หมายเหตุ: ท้ายชื่อสินค้าก่อน → ไม่พอที่ใช้ท้ายบรรทัดทอง → ไม่พอทั้งคู่คืน null (UI เตือน)
function placeGt800Remark(productNameEn, nameFont, goldLine) {
  const nameWidth = productNameEn
    ? productNameEn.length * GT800_O_NAME_CHAR_W * (nameFont[0] / GT800_O_NAME_REF_FONT) + GT800_O_REMARK_GAP
    : 0
  const nameX = Math.round(GT800_O_NAME_X + nameWidth)
  if (nameX + GT800_O_REMARK_SIZE <= GT800_O_NAME_RIGHT_LIMIT) {
    return { x: nameX, y: GT800_O_NAME_Y, row: 'name' }
  }

  const goldWidth = goldLine ? goldLine.length * GT800_O_GOLD_LINE_CHAR_W + GT800_O_REMARK_GAP : 0
  const goldX = Math.round(GT800_O_GOLD_LINE_X + goldWidth)
  if (goldX + GT800_O_REMARK_SIZE <= GT800_O_NAME_RIGHT_LIMIT) {
    return { x: goldX, y: GT800_O_GOLD_LINE_Y, row: 'gold' }
  }

  return null
}

// ตำแหน่งเลขลำดับชิ้น: ท้ายบรรทัดทอง (เลี่ยงสัญลักษณ์หมายเหตุถ้าอยู่บรรทัดเดียวกัน) → ท้ายบรรทัดรหัส/ราคา → ไม่พอคืน null
export function placeGt800UnitMark(text, goldLine, codeLine, remark) {
  const width = text.length * GT800_O_UNIT_MARK_CHAR_W
  const remarkOnGold = remark?.row === 'gold' ? GT800_O_REMARK_SIZE + GT800_O_REMARK_GAP : 0
  const goldX = Math.round(
    GT800_O_GOLD_LINE_X + (goldLine ? goldLine.length * GT800_O_GOLD_LINE_CHAR_W + GT800_O_UNIT_MARK_GAP : 0) + remarkOnGold
  )
  if (goldX + width <= GT800_O_NAME_RIGHT_LIMIT) return { x: goldX, y: GT800_O_GOLD_LINE_Y, row: 'gold' }

  const codeX = Math.round(
    GT800_O_CODE_LINE_X + (codeLine ? codeLine.length * GT800_O_CODE_LINE_CHAR_W + GT800_O_UNIT_MARK_GAP : 0)
  )
  if (codeX + width <= GT800_O_NAME_RIGHT_LIMIT) return { x: codeX, y: GT800_O_CODE_LINE_Y, row: 'code' }

  return null
}

// คืนตำแหน่ง/ขนาด (level ROOMY/TIGHT ที่เลือก + ข้อความแต่ละบรรทัด) ให้ test ได้โดยไม่ต้องยุ่งกับ dpiScale
export function layoutGt800(formValue, template) {
  const code = resolveLabelCode(formValue)
  const gems = Array.isArray(formValue?.gems) ? formValue.gems : []

  if (template === 'original') {
    const salePriceText = formValue?.hidePrice ? '' : formatLabelPrice(formValue?.salePrice)
    const codeLine = [code, salePriceText].filter(Boolean).join(' - ')
    const { level, formattedGems } = chooseGemLevel({ gems, checkLines: [codeLine], meta: formValue?.gemLabelMeta, abbreviate: formValue?.abbreviateGems !== false })

    const productNameEn = formValue?.productNameEn || ''
    const nameFont = computeGt800NameFont(productNameEn)
    const sizeText = normalizeGt800Size(formValue?.size)
    const goldLine = [formValue?.gold || '', sizeText].filter(Boolean).join(' ')

    const gemRows = buildGt800GemRows(formattedGems)
    const gem = computeGt800GemFont(gemRows.length, longestLength(gemRows), GT800_GEM_X)

    const remarkKey = isKnownRemarkSymbol(formValue?.remarkSymbol) ? formValue.remarkSymbol : ''
    const remarkPlacement = remarkKey ? placeGt800Remark(productNameEn, nameFont, goldLine) : null

    const unitMarkText = typeof formValue?.unitMark === 'string' ? formValue.unitMark.trim() : ''
    const unitMarkPlacement = unitMarkText ? placeGt800UnitMark(unitMarkText, goldLine, codeLine, remarkPlacement) : null

    return {
      template: 'original',
      remark: remarkPlacement ? { key: remarkKey, ...remarkPlacement } : null,
      remarkNoRoom: !!remarkKey && !remarkPlacement,
      unitMark: unitMarkPlacement ? { text: unitMarkText, ...unitMarkPlacement } : null,
      unitMarkNoRoom: !!unitMarkText && !unitMarkPlacement,
      levelName: level.name,
      code,
      codeLine,
      barcodeEnd: estimateGt800BarcodeEnd(code, GT800_O_BARCODE_X),
      productNameEn,
      nameFont,
      goldLine,
      gemColumnX: GT800_GEM_X,
      gemFont: gem.font,
      gemLineHeight: gem.lineHeight,
      codeLineFont: level.priceFontHorizontal,
      formattedGems,
      gemRows
    }
  }

  const sizeText = formValue?.size ? ` #${formValue.size}` : ''
  const goldSizeLine = `${formValue?.gold || ''}${sizeText}`
  const hasPrice = !formValue?.hidePrice && formValue?.price != null && formValue.price > 0
  const priceText = hasPrice ? formatLabelPrice(formValue.price) : ''
  const codeLine = [formValue?.productNumber, priceText].filter(Boolean).join(' - ')

  const formattedGems = formatGt800Gems(gems, formValue?.gemLabelMeta, formValue?.abbreviateGems !== false)
  const gemRows = buildGt800GemRows(formattedGems)
  const gem = computeGt800GemFont(gemRows.length, longestLength(gemRows), GT800_GEM_X)
  const productNameEn = formValue?.productNameEn || ''

  return {
    template: 'vertical',
    code,
    codeLine,
    goldSizeLine,
    productNameEn,
    nameFont: computeGt800NameFont(productNameEn),
    goldFont: fitGt800LeftFont({
      text: goldSizeLine,
      x: GT800_V_GOLD_X,
      baseFont: GT800_V_GOLD_FONT,
      charW: GT800_V_GOLD_CHAR_W,
      refFont: GT800_V_GOLD_FONT[0],
      minFont: GT800_V_MIN_FONT
    }),
    barcodeEnd: estimateGt800BarcodeEnd(code, GT800_V_BARCODE_X),
    gemColumnX: GT800_GEM_X,
    gemFont: gem.font,
    gemLineHeight: gem.lineHeight,
    codeLineFont: fitGt800LeftFont({
      text: codeLine,
      x: GT800_V_CODE_LINE_X,
      baseFont: GT800_V_CODE_LINE_FONT,
      charW: GT800_V_CODE_LINE_CHAR_W,
      refFont: GT800_V_CODE_LINE_FONT[0],
      minFont: GT800_V_MIN_FONT
    }),
    formattedGems,
    gemRows
  }
}

// header ร่วมของทุกแท็บ GT800 — ต่อท้าย ^XA ตัวที่สองด้วย ^PMN^LH0,0 ก่อน แล้วเมื่อ rotate180 ตามด้วย ^POI^PW600 (จุดเริ่ม label format)
// ^PW600 เป็นค่าคงที่ตามสเปกความกว้างป้าย ไม่คูณ dpiScale
// ส่งทิศทางพิมพ์ให้ชัดทุกครั้ง (ไม่เชื่อค่าที่เครื่องจำไว้): ไม่กลับด้าน + จุดเริ่ม 0,0 — ตามด้วย ^PON/^POI
const GT800_ORIENTATION_RESET = '^PMN^LH0,0'

function gt800Header(s, rotate180, labelHeight = GT800_LABEL_HEIGHT, printWidth = 600) {
  const header = `^XA^LL${s(labelHeight)}^MD15^LT0^XZ^XA${GT800_ORIENTATION_RESET}`
  return rotate180 ? `${header}^POI^PW${printWidth}` : `${header}^PON`
}

function buildGemFieldsZpl(layout, s) {
  let fields = ''
  let y = GEM_START_Y
  const x = s(layout.gemColumnX)
  layout.gemRows.forEach((gem) => {
    fields += `^FO${x},${s(y)}^A0N,${s(layout.gemFont[0])},${s(layout.gemFont[1])}^FD${gem}^FS`
    y += layout.gemLineHeight
  })
  return fields
}

export function generateGt800ZPL(formValue, dpiScale = 1, options = {}) {
  const s = (n) => Math.round(n * dpiScale)
  const layout = layoutGt800(formValue, 'original')

  let zpl = gt800Header(s, options.rotate180)

  zpl += `^FO${s(GT800_MADE_IN_X)},${s(GT800_MADE_IN_Y)}^A0N,${s(GT800_MADE_IN_FONT[0])},${s(GT800_MADE_IN_FONT[1])}^FD${formValue?.madeIn || ''}^FS`

  if (layout.productNameEn) {
    zpl += `^FO${s(GT800_O_NAME_X)},${s(GT800_O_NAME_Y)}^A0N,${s(layout.nameFont[0])},${s(layout.nameFont[1])}^FD${layout.productNameEn}^FS`
  }

  zpl += `^FO${s(GT800_O_BARCODE_X)},${s(GT800_O_BARCODE_Y)}^BY${s(GT800_O_BARCODE_MODULE)},${GT800_O_BARCODE_RATIO},${s(GT800_O_BARCODE_HEIGHT)}^BCN,${s(GT800_O_BARCODE_HEIGHT)},N,N^FD${layout.code}^FS`

  zpl += `^FO${s(GT800_O_CODE_LINE_X)},${s(GT800_O_CODE_LINE_Y)}^A0N,${s(layout.codeLineFont[0])},${s(layout.codeLineFont[1])}^FD${layout.codeLine}^FS`

  zpl += `^FO${s(GT800_O_GOLD_LINE_X)},${s(GT800_O_GOLD_LINE_Y)}^A0N,${s(GT800_O_GOLD_LINE_FONT[0])},${s(GT800_O_GOLD_LINE_FONT[1])}^FD${layout.goldLine}^FS`

  if (layout.remark) {
    zpl += buildRemarkSymbolZpl(layout.remark.key, layout.remark.x, layout.remark.y, dpiScale)
  }

  if (layout.unitMark) {
    zpl += `^FO${s(layout.unitMark.x)},${s(layout.unitMark.y)}^A0N,${s(GT800_O_UNIT_MARK_FONT)},${s(GT800_O_UNIT_MARK_FONT)}^FD${layout.unitMark.text}^FS`
  }

  zpl += buildGemFieldsZpl(layout, s)

  zpl += '^XZ'

  return zpl
}

// ประมาณเวอร์ชัน QR จากความยาว URL (byte mode ECC L) — ใช้ร่วมกันระหว่าง pickQrMagnification และ layoutGt800Qr
function resolveQrVersion(url) {
  const byteLength = (url || '').length
  const entry = QR_BYTE_CAPACITY.find((item) => byteLength <= item.capacity)
  return entry ? entry.version : QR_BYTE_CAPACITY[QR_BYTE_CAPACITY.length - 1].version
}

// เลือก magnification ของ QR ที่ยังพอดีกับแถบ (ไม่ต่ำกว่า 2)
export function pickQrMagnification(url) {
  const version = resolveQrVersion(url)
  const modules = 17 + 4 * version

  return modules * 3 <= GT800_QR_MAX_DOTS ? 3 : 2
}

// คืนตำแหน่ง/ขนาดของบล็อกข้อความ + QR (แท็บ original-qr) ให้ test/preview ใช้ได้โดยไม่ต้องยุ่งกับ dpiScale
export function layoutGt800Qr(formValue) {
  const code = resolveLabelCode(formValue)
  const productNameEn = formValue?.productNameEn || ''
  const salePriceText = formValue?.hidePrice ? '' : formatLabelPrice(formValue?.salePrice)
  const codeLine = [code, salePriceText].filter(Boolean).join(' - ')
  const goldLine = `${formValue?.gold || ''} ${formValue?.size || ''}`.trim()
  const url = formValue?.publicUrl || ''

  const blockRight = Math.max(
    GT800_QR_NAME_X + productNameEn.length * GT800_QR_NAME_CHAR_W,
    GT800_QR_BARCODE_X + (GT800_QR_BARCODE_CHAR_W * code.length + GT800_QR_BARCODE_QUIET),
    GT800_QR_CODE_LINE_X + codeLine.length * GT800_QR_CODE_LINE_CHAR_W,
    GT800_QR_GOLD_LINE_X + goldLine.length * GT800_QR_GOLD_LINE_CHAR_W
  )

  const version = resolveQrVersion(url)
  const mag = pickQrMagnification(url)
  const modules = 17 + 4 * version
  const qrSize = modules * mag

  const qrX = Math.round(
    Math.min(GT800_QR_X, Math.max(blockRight + GT800_QR_MIN_GAP, (blockRight + GT800_QR_RIGHT_EDGE) / 2 - qrSize / 2))
  )

  return { code, codeLine, goldLine, productNameEn, blockRight, qrSize, mag, qrX }
}

// แท็บ original-qr — บล็อกข้อความชิดซ้าย 4 บรรทัด (ไม่มีพลอย) + QR วางกลางพื้นที่ว่างด้านขวาของบล็อก
export function generateGt800ZPLQr(formValue, dpiScale = 1, options = {}) {
  const s = (n) => Math.round(n * dpiScale)
  const layout = layoutGt800Qr(formValue)
  const url = formValue?.publicUrl || ''

  let zpl = gt800Header(s, options.rotate180)

  zpl += `^FO${s(GT800_MADE_IN_X)},${s(GT800_MADE_IN_Y)}^A0N,${s(GT800_MADE_IN_FONT[0])},${s(GT800_MADE_IN_FONT[1])}^FD${formValue?.madeIn || ''}^FS`

  if (layout.productNameEn) {
    zpl += `^FO${s(GT800_QR_NAME_X)},${s(GT800_QR_NAME_Y)}^A0N,${s(GT800_QR_NAME_FONT[0])},${s(GT800_QR_NAME_FONT[1])}^FD${layout.productNameEn}^FS`
  }

  zpl += `^FO${s(GT800_QR_BARCODE_X)},${s(GT800_QR_BARCODE_Y)}^BY${s(GT800_QR_BARCODE_MODULE)},${GT800_QR_BARCODE_RATIO},${s(GT800_QR_BARCODE_HEIGHT)}^BCN,${s(GT800_QR_BARCODE_HEIGHT)},N,N^FD${layout.code}^FS`

  zpl += `^FO${s(GT800_QR_CODE_LINE_X)},${s(GT800_QR_CODE_LINE_Y)}^A0N,${s(GT800_QR_CODE_LINE_FONT[0])},${s(GT800_QR_CODE_LINE_FONT[1])}^FD${layout.codeLine}^FS`

  zpl += `^FO${s(GT800_QR_GOLD_LINE_X)},${s(GT800_QR_GOLD_LINE_Y)}^A0N,${s(GT800_QR_GOLD_LINE_FONT[0])},${s(GT800_QR_GOLD_LINE_FONT[1])}^FD${layout.goldLine}^FS`

  if (url) {
    const mag = Math.max(1, Math.round(layout.mag * dpiScale))
    zpl += `^FO${s(layout.qrX)},${s(GT800_QR_Y)}^BQN,2,${mag}^FDLA,${url}^FS`
  }

  zpl += '^XZ'

  return zpl
}

export function generateGt800ZPLVertical(formValue, dpiScale = 1, options = {}) {
  const s = (n) => Math.round(n * dpiScale)
  const layout = layoutGt800(formValue, 'vertical')

  let zpl = gt800Header(s, options.rotate180)

  zpl += `^FO${s(GT800_MADE_IN_X)},${s(GT800_MADE_IN_Y)}^A0N,${s(GT800_MADE_IN_FONT[0])},${s(GT800_MADE_IN_FONT[1])}^FD${formValue?.madeIn || ''}^FS`

  zpl += `^FO${s(GT800_V_NAME_X)},${s(GT800_V_NAME_Y)}^A0N,${s(layout.nameFont[0])},${s(layout.nameFont[1])}^FD${layout.productNameEn}^FS`

  zpl += `^FO${s(GT800_V_GOLD_X)},${s(GT800_V_GOLD_Y)}^A0N,${s(layout.goldFont[0])},${s(layout.goldFont[1])}^FD${layout.goldSizeLine}^FS`

  zpl += `^FO${s(GT800_V_BARCODE_X)},${s(GT800_V_BARCODE_Y)}^BY${s(GT800_V_BARCODE_MODULE)},${GT800_V_BARCODE_RATIO},${s(GT800_V_BARCODE_HEIGHT)}^BCN,${s(GT800_V_BARCODE_HEIGHT)},N,N^FD${layout.code}^FS`

  if (layout.codeLine) {
    zpl += `^FO${s(GT800_V_CODE_LINE_X)},${s(GT800_V_CODE_LINE_Y)}^A0N,${s(layout.codeLineFont[0])},${s(layout.codeLineFont[1])}^FD${layout.codeLine}^FS`
  }

  zpl += buildGemFieldsZpl(layout, s)

  zpl += '^XZ'

  return zpl
}

// ─────────────────────────────────────────────────────────────
// GT800: ป้ายเล็ก 80×14 มม. = 640×112 dots ที่ 203 dpi — รูปทรงเดียวกับป้าย GT800 เดิม (มีหางป้าย) แต่ยาวขึ้น
// หางป้ายซ้าย x≈0–250 (ยาวเท่าป้ายเดิม มีแค่ MADE IN THAILAND) · หัวป้ายสีขาว x≈250–640 ไม่มีแถบส้ม ใช้ได้เต็มความสูง
// หัวป้ายพับครึ่งที่ x=445: หน้า (x 256–440) บรรทัด 1 แม่พิมพ์ - เลขที่ผลิต / บรรทัด 2 รหัสราคา+สีทอง+กะรัต น้ำหนักทอง ไซซ์ท้ายบรรทัด / บรรทัด 3 บาร์โค้ด
// หลัง (x 450–628) รายการพลอยเรียงตามลำดับ master (labelSort) 1 พลอยต่อแถวเสมอ — เว้นขอบขวา ~12 dots เพราะยังไม่ได้วัดขอบกระดาษจริง
// ข้อความทุกบรรทัดต้องไม่ข้ามแนวพับ (เว้นขอบ ~5 dots ทั้งสองฝั่ง) — ย่อฟอนต์อัตโนมัติเมื่อยาว
// ─────────────────────────────────────────────────────────────

const GT800_S_LABEL_WIDTH = 640
const GT800_S_LABEL_HEIGHT = 112

const GT800_S_HEAD_X = 250 // หัวป้ายเริ่มที่นี่ (ซ้ายของนี้คือหางป้าย)
const GT800_S_FOLD_X = GT800_S_HEAD_X + 195
const GT800_S_FRONT_X = GT800_S_HEAD_X + 6
const GT800_S_FRONT_RIGHT = GT800_S_FOLD_X - 5
const GT800_S_BACK_X = GT800_S_FOLD_X + 5
const GT800_S_BACK_RIGHT = GT800_S_LABEL_WIDTH - 12

const GT800_S_DEFAULT_MADE_IN = 'MADE IN THAILAND'

const GT800_S_LINE1_Y = 8
const GT800_S_LINE2_Y = 38
const GT800_S_BARCODE_Y = 70
const GT800_S_BARCODE_HEIGHT = 32
const GT800_S_BARCODE_MODULE = 1
const GT800_S_BARCODE_RATIO = '3.0:1'

const GT800_S_LINE_FONT = 22 // ฟอนต์พื้นฐานบรรทัด 1-2
const GT800_S_LINE_CHAR_W = 0.54 // dot ต่อ 1 หน่วยความกว้างฟอนต์ (ตัวพิมพ์ใหญ่+ตัวเลข+ขีด วัดจากภาพ Labelary ได้ 0.52 + เผื่อ)
const GT800_S_STAMP_RIGHT = 245 // ตราราคาทอง+วันที่ชิดซ้ายของหัวป้าย (หัวเริ่ม 250) เผื่อ 5 dot
const GT800_S_STAMP_MIN_W = 8
const GT800_S_LINE_MIN_W = 9 // ความกว้างฟอนต์ต่ำสุดก่อนตัดชื่อแม่พิมพ์
const GT800_S_LINE_MIN_H = 12
const GT800_S_LINE_HEIGHT_RATIO = 1.3 // สูง/กว้าง สูงสุดเมื่อบีบความกว้าง

const GT800_S_GEM_TOP = 8
const GT800_S_GEM_BOTTOM = 104
const GT800_S_GEM_FONT = 18 // สูงสูงสุด
const GT800_S_GEM_CHAR_W = 0.46

// ลำดับพลอยสำรอง (ใช้เมื่อ API ยังไม่ส่ง labelSort) — DI, RU, SA, EM, PS, YS, AM, BT, CI, GA, PE
const GT800_S_GEM_FALLBACK_ORDER = ['DI', 'RU', 'SA', 'EM', 'PS', 'YS', 'AM', 'BT', 'CI', 'GA', 'PE']

// รหัสราคา: "0" + ราคาขาย (จำนวนเต็ม) ตัดหลักสุดท้ายทิ้ง เช่น 409500 → 040950 · ไม่มีราคา → ''
export function formatPriceCode(value) {
  const num = Number(value)
  if (value == null || !Number.isFinite(num) || num <= 0) return ''
  const body = String(Math.trunc(num)).slice(0, -1)
  return body ? `0${body}` : ''
}

// map master gem → { CODE: { labelCode, labelSort } } — labelSort ไม่มีใน response (API เก่า) = undefined, null = ไม่กำหนดลำดับ
// เพิ่ม index ชื่ออังกฤษ (nameEn) → { code, label } ไว้ใน property ไม่ enumerable (__names) ใช้ย่อข้อความพลอยอิสระ
export function buildGemLabelMeta(masterGems) {
  const meta = {}
  const names = new Map()
  ;(Array.isArray(masterGems) ? masterGems : []).forEach((gem) => {
    const code = String(gem?.code ?? '').trim().toUpperCase()
    if (!code) return
    const labelCode = gem.labelCode ? String(gem.labelCode).trim().toUpperCase() : null
    meta[code] = {
      labelCode,
      labelSort: 'labelSort' in gem ? gem.labelSort : undefined
    }
    const key = normalizeGemName(gem.nameEn)
    if (!key || !/^[\x20-\x7E]+$/.test(key) || names.has(key)) return
    const candidate = labelCode || code
    names.set(key, { code, label: /^[A-Z0-9]+$/.test(candidate) ? candidate : null })
  })
  const pattern = [...names.keys()]
    .sort((x, y) => y.length - x.length)
    .map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'))
    .join('|')
  const re = pattern ? new RegExp(`(?<![A-Za-z])(?:${pattern})(?![A-Za-z])`, 'gi') : null
  Object.defineProperty(meta, '__names', { value: { map: names, re }, enumerable: false, writable: true, configurable: true })
  return meta
}

function hasGemMeta(meta) {
  return !!meta && (Object.keys(meta).length > 0 || !!getMasterNameIndex(meta))
}

// จับชื่อพลอยแรกสุดในข้อความด้วยตาราง master → { code, label } หรือ null
function matchMasterGem(text, index) {
  index.re.lastIndex = 0
  const found = index.re.exec(text)
  return found ? index.map.get(normalizeGemName(found[0])) || null : null
}

// รหัส master (DI/RU/…) ของข้อความพลอย — ชื่อเต็มที่ปรากฏก่อนสุดชนะ ไม่เจอชื่อค่อยหารหัสย่อนำหน้า (ข้อความที่ย่อมาแล้ว)
export function detectGemCode(text, meta) {
  const source = String(text ?? '')
  const index = getMasterNameIndex(meta)
  if (index) {
    const matched = matchMasterGem(source, index)
    if (matched) return matched.code
  } else {
    let best = null
    GT800_GEM_CODES.forEach(({ re, code }) => {
      const at = source.search(re)
      if (at >= 0 && (best === null || at < best.index)) best = { index: at, code }
    })
    if (best) return best.code
  }
  const abbreviated = source.match(/^\s*\d*\s*([A-Z]{2})(?![A-Za-z])/)
  return abbreviated ? abbreviated[1] : ''
}

function resolveGemSortKey(code, meta) {
  const entry = code ? meta?.[code] : undefined
  if (entry && entry.labelSort !== undefined) {
    return typeof entry.labelSort === 'number' && Number.isFinite(entry.labelSort) ? entry.labelSort : null
  }
  const fallbackIndex = GT800_S_GEM_FALLBACK_ORDER.indexOf(code)
  return fallbackIndex >= 0 ? fallbackIndex : null
}

// ย่อ + เรียงพลอย: labelSort น้อย→มาก, ไม่มี labelSort ต่อท้ายเรียงตามรหัสบนป้าย (ตัวอักษร) · rawText = ไม่แทรกช่องว่างหลังจำนวน
function buildSortedGemEntries(gems, meta, abbreviate = true) {
  const index = getMasterNameIndex(meta)
  const entries = (Array.isArray(gems) ? gems : [])
    .filter(Boolean)
    .map((gem, position) => {
      let rawText = abbreviate ? abbreviateGemText(formatGemText(gem), meta) : formatGemText(gem)
      let code
      let labelCode
      if (index) {
        const matched = matchMasterGem(String(gem), index)
        code = matched ? matched.code : detectGemCode(gem, meta)
        labelCode = matched?.label || code
      } else {
        code = detectGemCode(gem, meta)
        labelCode = (code && meta?.[code]?.labelCode) || code
        if (abbreviate && code && labelCode && labelCode !== code) {
          rawText = rawText.replace(new RegExp(`(?<![A-Za-z])${code}(?![A-Za-z])`), labelCode)
        }
      }
      return { rawText, labelCode, sortKey: resolveGemSortKey(code, meta), position }
    })

  entries.sort((a, b) => {
    const aHas = a.sortKey !== null
    const bHas = b.sortKey !== null
    if (aHas && bHas) return a.sortKey - b.sortKey || a.position - b.position
    if (aHas) return -1
    if (bHas) return 1
    return a.labelCode.localeCompare(b.labelCode) || a.position - b.position
  })
  return entries
}

export function sortGt800LabelGems(gems, meta = {}, abbreviate = true) {
  return buildSortedGemEntries(gems, meta, abbreviate).map((entry) => entry.rawText.replace(/^(\d+)(?=[A-Z])/, '$1 '))
}

// ฟอนต์ 1 บรรทัดให้พอดี budget: ฟอนต์เต็มก่อน → บีบความกว้าง → ถึงขั้นต่ำแล้ว overflow=true
function fitGt800SmallLine(text, budget) {
  const base = GT800_S_LINE_FONT
  const size = Math.floor(budget / (Math.max(1, text.length) * GT800_S_LINE_CHAR_W))
  if (size >= base) return { font: [base, base], overflow: false }
  if (size < GT800_S_LINE_MIN_W) return { font: [GT800_S_LINE_MIN_H, GT800_S_LINE_MIN_W], overflow: true }
  const height = Math.max(GT800_S_LINE_MIN_H, Math.min(base, Math.round(size * GT800_S_LINE_HEIGHT_RATIO)))
  return { font: [height, size], overflow: false }
}

// จัดแถวพลอยหลังป้าย: 1 พลอยต่อแถวเสมอ (ไม่จับคู่) · สูง = min(18, พื้นที่/จำนวนแถว) · กว้างบีบให้แถวยาวสุดไม่เกินขอบขวา
function layoutGt800SmallGems(texts) {
  if (texts.length === 0) return { rows: [], font: [GT800_S_GEM_FONT, GT800_S_GEM_FONT], lineHeight: GT800_S_GEM_FONT }

  const budget = GT800_S_BACK_RIGHT - GT800_S_BACK_X
  const stack = GT800_S_GEM_BOTTOM - GT800_S_GEM_TOP
  const rows = texts
  const height = Math.max(1, Math.min(GT800_S_GEM_FONT, Math.floor(stack / rows.length)))
  const width = Math.max(1, Math.min(height, GT800_S_GEM_FONT, Math.floor(budget / (longestLength(rows) * GT800_S_GEM_CHAR_W))))
  return { rows, font: [height, width], lineHeight: height }
}

// ไซซ์สินค้า (เบอร์แหวน/ความยาวสร้อย) -> '#54' — ตัด # ซ้ำ, ว่าง/0/ไม่มีตัวเลข = ''
export function formatLabelSize(size) {
  const value = String(size ?? '').trim().replace(/^#+/, '').trim().replace(/[\^~]/g, '')
  if (!value || !/\d/.test(value)) return ''
  if (Number(value) === 0) return ''
  return `#${value}`
}

// ปัดครึ่งขึ้นจากสตริงทศนิยมตรง ๆ (ไม่ผ่าน float — 1.775 ต้องได้ 1.78) · ไม่ใช่ตัวเลขล้วน = null
function roundDecimalString(raw, places) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(String(raw ?? '').trim())
  if (!match) return null
  const intPart = match[1]
  const frac = match[2] || ''
  if (frac.length <= places) return places > 0 ? `${intPart}.${frac.padEnd(places, '0')}` : intPart
  // บวก 1 ทีละหลักจากท้าย (ไม่ใช้ Number/BigInt เพื่อกันเพี้ยน)
  const chars = (intPart + frac.slice(0, places)).split('')
  if (frac.charCodeAt(places) >= 53) {
    let i = chars.length - 1
    while (i >= 0 && chars[i] === '9') chars[i--] = '0'
    if (i >= 0) chars[i] = String(Number(chars[i]) + 1)
    else chars.unshift('1')
  }
  const digits = chars.join('').padStart(places + 1, '0')
  return `${digits.slice(0, digits.length - places)}.${digits.slice(digits.length - places)}`
}

// ป้าย 80×14 — ตัวเลขหน้า "ct" บังคับทศนิยม 3 ตำแหน่ง (0.2 → 0.200) · ไม่แตะเลขที่มี , - . นำหน้า (0,25ct / 0.10-0.15ct)
export function fixLabelCarat(text) {
  if (!text) return text || ''
  return String(text).replace(/(?<![\d.,-])(\d+(?:\.\d+)?)(?=\s*ct)/gi, (num) => roundDecimalString(num, 3) ?? num)
}

// ป้าย 80×14 — น้ำหนักทองบังคับทศนิยม 2 ตำแหน่ง (1.7 → 1.70) · ว่าง/ไม่ใช่ตัวเลข คงเดิม
export function fixLabelGoldWeight(value) {
  return roundDecimalString(value, 2) ?? value
}

// ข้อความบรรทัด 2: {รหัสราคา}{สีทอง}{กะรัต}  {น้ำหนัก}g  #{ไซซ์} — ส่วนที่ไม่มีข้อมูลข้ามไป (เงินพิมพ์ SV ต่อท้ายรหัสราคาเหมือนทอง เช่น 0205SV · ไม่มีข้อมูลโลหะ = ไม่ต่อสี/กะรัต)
export function buildGt800SmallLine2(formValue, { withSize = true } = {}) {
  // โหมดราคาเต็ม: caller ส่ง labelPriceText ('$250') มา — เว้น 1 ช่องก่อนสีทอง · ไม่ส่ง = โหมดรหัสราคาเดิม
  const fullPriceMode = typeof formValue?.labelPriceText === 'string'
  const metal = `${formValue?.goldColorCode || ''}${formValue?.goldKarat || ''}`
  const weight = formValue?.goldWeight ? `${fixLabelGoldWeight(formValue.goldWeight)}g` : ''
  const size = withSize ? formatLabelSize(formValue?.size) : ''
  let head
  if (fullPriceMode) {
    const priceText = formValue.hidePrice ? '' : formValue.labelPriceText.replace(/[^\x20-\x7E]|[\^~]/g, '').trim()
    head = [priceText, metal].filter(Boolean).join(' ')
  } else {
    const priceCode = formValue?.hidePrice ? '' : formatPriceCode(formValue?.salePrice)
    head = `${priceCode}${metal}`
  }
  return [head, weight, size].filter(Boolean).join('  ')
}

function mapGt800SmallGems(gems) {
  return Array.isArray(gems) ? gems.map((gem) => (typeof gem === 'string' ? fixLabelCarat(gem) : gem)) : gems
}

export function layoutGt800Small(formValue) {
  const code = resolveLabelCode(formValue)
  const budget = GT800_S_FRONT_RIGHT - GT800_S_FRONT_X

  let mold = formValue?.hideMold ? '' : String(formValue?.mold ?? '').trim()
  const composeLine1 = () => (mold ? `${mold} - ${code}` : code)
  let line1Fit = fitGt800SmallLine(composeLine1(), budget)
  while (line1Fit.overflow && mold.length > 1) {
    mold = mold.slice(0, -1)
    line1Fit = fitGt800SmallLine(composeLine1(), budget)
  }

  let line2 = buildGt800SmallLine2(formValue)
  if (fitGt800SmallLine(line2, budget).overflow) line2 = buildGt800SmallLine2(formValue, { withSize: false })
  const gem = layoutGt800SmallGems(sortGt800LabelGems(mapGt800SmallGems(formValue?.gems), formValue?.gemLabelMeta, formValue?.abbreviateGems !== false))

  return {
    code,
    foldX: GT800_S_FOLD_X,
    headX: GT800_S_HEAD_X,
    frontX: GT800_S_FRONT_X,
    line1: composeLine1(),
    line1Font: line1Fit.font,
    line2,
    line2Font: fitGt800SmallLine(line2, budget).font,
    barcodeEnd: estimateGt800BarcodeEnd(code, GT800_S_FRONT_X),
    barcodeRightLimit: GT800_S_FRONT_RIGHT,
    gemRows: gem.rows,
    gemFont: gem.font,
    gemLineHeight: gem.lineHeight,
    gemX: GT800_S_BACK_X,
    gemRightLimit: GT800_S_BACK_RIGHT
  }
}

// ฟอนต์หางป้ายเมื่อมีตราราคาทอง: คงความสูง บีบความกว้างให้ข้อความจบไม่เกิน GT800_S_STAMP_RIGHT
export function getGt800SmallTailFont(text) {
  const budget = GT800_S_STAMP_RIGHT - GT800_MADE_IN_X
  const width = Math.floor(budget / (Math.max(1, text.length) * GT800_S_LINE_CHAR_W))
  return [GT800_MADE_IN_FONT[0], Math.max(GT800_S_STAMP_MIN_W, Math.min(GT800_MADE_IN_FONT[1], width))]
}

// ตราหางป้าย = "00" + 2 หลักแรกของราคาทอง (จำนวนเต็ม) + วันที่พิมพ์ yyyyMMdd — ราคาว่าง/ไม่ถึง 2 หลัก = ''
export function formatGoldDateStamp(goldPrice, date = new Date()) {
  const digits = String(Math.trunc(Number(goldPrice) || 0))
  if (!/^\d{2,}$/.test(digits)) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `00${digits.slice(0, 2)}${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
}

export function generateGt800ZPLSmall(formValue, dpiScale = 1, options = {}) {
  const s = (n) => Math.round(n * dpiScale)
  const layout = layoutGt800Small(formValue)

  // ส่ง ^PW ทุกครั้ง (ไม่ผูกกับ rotate180) กันเครื่องที่จำ ^PW600 ไว้ตัดพลอยช่วง x 600–628
  let zpl = `^XA^LL${s(GT800_S_LABEL_HEIGHT)}^MD15^LT0^XZ^XA${GT800_ORIENTATION_RESET}${options.rotate180 ? '^POI' : '^PON'}^PW${s(GT800_S_LABEL_WIDTH)}`

  const madeIn = formValue?.madeIn || GT800_S_DEFAULT_MADE_IN
  const stamp = formValue?.goldDateStamp || ''
  const tailFont = stamp ? getGt800SmallTailFont(`${stamp} ${madeIn}`) : GT800_MADE_IN_FONT
  const tailText = stamp ? `${stamp} ${madeIn}` : madeIn
  zpl += `^FO${s(GT800_MADE_IN_X)},${s(GT800_MADE_IN_Y)}^A0N,${s(tailFont[0])},${s(tailFont[1])}^FD${tailText}^FS` // ค่าสำรองเมื่อ caller ไม่ส่ง madeIn (ตัวอย่างบนจอใช้ค่าเดียวกัน)

  zpl += `^FO${s(GT800_S_FRONT_X)},${s(GT800_S_LINE1_Y)}^A0N,${s(layout.line1Font[0])},${s(layout.line1Font[1])}^FD${layout.line1}^FS`

  if (layout.line2) {
    zpl += `^FO${s(GT800_S_FRONT_X)},${s(GT800_S_LINE2_Y)}^A0N,${s(layout.line2Font[0])},${s(layout.line2Font[1])}^FD${layout.line2}^FS`
  }

  zpl += `^FO${s(GT800_S_FRONT_X)},${s(GT800_S_BARCODE_Y)}^BY${s(GT800_S_BARCODE_MODULE)},${GT800_S_BARCODE_RATIO},${s(GT800_S_BARCODE_HEIGHT)}^BCN,${s(GT800_S_BARCODE_HEIGHT)},N,N^FD${layout.code}^FS`

  let y = GT800_S_GEM_TOP
  layout.gemRows.forEach((row) => {
    zpl += `^FO${s(layout.gemX)},${s(y)}^A0N,${s(layout.gemFont[0])},${s(layout.gemFont[1])}^FD${row}^FS`
    y += layout.gemLineHeight
  })

  zpl += '^XZ'

  return zpl
}
