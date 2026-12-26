// ตรวจสีทอง/% ทองของแถวรับสินค้าผลิตว่าขัดกับใบงาน/วัตถุดิบ/ล็อตที่เติมหรือไม่
// กฎสีที่จะถูกบันทึกต้องตรงกับ API: ResolvePieceProductionType (ชิ้นใหม่) และ LotProductionType (เติมล็อต)
import { isSilverMetal } from '@/services/helper/receipt-lot/receipt-lot.js'

const KARATS = ['9', '10', '14', '18', '22']

// ตระกูลสีทอง -- สีผสมใน master (White/Pink Gold, Yellow/Pink Gold) อยู่มากกว่าหนึ่งตระกูล
const COLOR_FAMILIES = [
  { code: 'WG', name: 'White Gold', word: /white/i },
  { code: 'YG', name: 'Yellow Gold', word: /yellow/i },
  { code: 'PG', name: 'Pink Gold', word: /pink/i }
]

const KEY_PREFIX = 'view.receiptStock.product.goldMismatch'

const upper = (value) =>
  String(value ?? '')
    .trim()
    .toUpperCase()

// เทียบแบบทั้งคำ
const wordPattern = (word) =>
  new RegExp(`(?<![A-Za-z0-9_])${word.replace(/\s+/g, '\\s*')}(?![A-Za-z0-9_])`, 'gi')

const KARAT_PATTERNS = KARATS.map((k) => ({ karat: `${k}K`, pattern: wordPattern(`${k}K`) }))
const COLOR_PATTERNS = COLOR_FAMILIES.map(({ code, name }) => [
  wordPattern(code),
  wordPattern(name)
])

// "White/Pink Gold" = ทั้ง White Gold และ Pink Gold
const SHARED_GOLD_PATTERN = /\b(white|yellow|pink)\s*\/\s*(?=(?:white|yellow|pink)\s*gold)/gi

// ไม่จับส่วนของรหัสสินค้าที่ต่อด้วยเลขล้วน เช่น MD-WG-205
function hasWord(text, pattern) {
  return [...text.matchAll(pattern)].some((m) => {
    const before = text.slice(0, m.index)
    const after = text.slice(m.index + m[0].length)
    return !/(?<![A-Za-z0-9])\d+-$/.test(before) && !/^-\d+(?![A-Za-z0-9])/.test(after)
  })
}

const nameText = (name) => String(name ?? '').replace(SHARED_GOLD_PATTERN, '$1 Gold/')

export function parseNameKarats(names) {
  return KARAT_PATTERNS.filter(({ pattern }) =>
    names.some((name) => hasWord(nameText(name), pattern))
  ).map(({ karat }) => karat)
}

export function parseNameColors(names) {
  return COLOR_PATTERNS.map((patterns, family) => ({ patterns, family }))
    .filter(({ patterns }) =>
      names.some((name) => patterns.some((p) => hasWord(nameText(name), p)))
    )
    .map(({ family }) => family)
}

export function normalizeKarat(value) {
  const number = String(value ?? '').match(/\d+/)?.[0]
  return KARATS.includes(number) ? `${number}K` : ''
}

function findGold(value, masterGold) {
  const key = upper(value)
  return masterGold.find((g) => upper(g.code) === key || upper(g.nameEn) === key)
}

function familiesOf(code, nameEn) {
  return COLOR_FAMILIES.map((family, index) => ({ family, index }))
    .filter(
      ({ family }) =>
        upper(code) === family.code ||
        upper(nameEn) === family.code ||
        family.word.test(String(nameEn ?? ''))
    )
    .map(({ index }) => index)
}

// { key, families, nameEn, nameTh } ของสีจากค่าที่เป็นรหัสหรือชื่อใน master — ว่าง/ยังไม่โหลด master = null
function toColor(value, masterGold) {
  if (!upper(value) || !masterGold.length) return null
  const gold = findGold(value, masterGold)
  const nameEn = gold?.nameEn || String(value).trim()
  return {
    key: upper(nameEn),
    families: familiesOf(gold?.code || value, nameEn),
    nameEn,
    nameTh: gold?.nameTh || nameEn
  }
}

function familyColor(family, masterGold) {
  const gold = masterGold.find((g) => {
    const families = familiesOf(g.code, g.nameEn)
    return families.length === 1 && families[0] === family
  })
  const { name } = COLOR_FAMILIES[family]
  return { nameEn: gold?.nameEn || name, nameTh: gold?.nameTh || name }
}

export function goldCodes(materials) {
  const codes = (materials || [])
    .filter((m) => upper(m.type) === 'GOLD')
    .map((m) => upper(m.typeCode))
    .filter(Boolean)
  return [...new Set(codes)]
}

// สีจากวัตถุดิบ — ไม่ชัด (ไม่มี/หลายรหัส/ไม่รู้จัก/เป็นเงิน) = null
function materialColor(codes, masterGold) {
  if (codes.length !== 1) return null
  const gold = masterGold.find((g) => g.isActive !== false && upper(g.code) === codes[0])
  if (!gold || isSilverMetal(gold.code) || isSilverMetal(gold.nameEn)) return null
  return toColor(gold.code, masterGold)
}

export function evaluateGoldRow({
  row,
  planType,
  planGoldSize,
  masterGold = [],
  lot = null,
  sku = null
}) {
  const result = { warnings: [], consequences: [], info: null }
  if (!row || row.isReceipt || isSilverMetal(planType)) return result

  // master ยังไม่มา ห้ามตัดสินเรื่องสี (% ยังตรวจได้)
  const checkColor = masterGold.length > 0
  const planColor = toColor(planType, masterGold)
  const planSize = normalizeKarat(planGoldSize)
  const codes = goldCodes(row.materials)
  const fromMaterial = materialColor(codes, masterGold)
  const saved = fromMaterial || planColor
  const source = fromMaterial ? 'material' : 'plan'

  if (row.topUpStockNumber) {
    if (!lot) return result
    const stockNumber = row.topUpStockNumber
    const lotSize = normalizeKarat(lot.productionTypeSize)
    const lotColor = toColor(lot.productionType, masterGold)
    const detail = {}
    if (lotSize && planSize && lotSize !== planSize) {
      result.warnings.push({ code: 'lotSize', stockNumber, lotSize, planSize })
      detail.size = lotSize
    }
    if (lotColor && saved && lotColor.key !== saved.key) {
      result.warnings.push({ code: 'lotColor', stockNumber, lotColor, color: saved, source })
      detail.color = lotColor
    }
    if (result.warnings.length) result.consequences.push({ code: 'lot', stockNumber, ...detail })
    return result
  }

  const names = [row.productNameEN, row.productNameTH]

  const nameKarats = parseNameKarats(names)
  if (planSize && nameKarats.length && !nameKarats.includes(planSize)) {
    result.warnings.push({ code: 'nameSize', nameSize: nameKarats.join('/'), planSize })
    result.consequences.push({ code: 'savedSize', size: planSize })
  }

  const nameColors = parseNameColors(names)
  const colorConflict =
    !!saved?.families.length &&
    nameColors.length > 0 &&
    !nameColors.some((family) => saved.families.includes(family))
  if (colorConflict) {
    const nameColor = nameColors.map((family) => familyColor(family, masterGold))
    result.warnings.push({ code: 'nameColor', nameColor, color: saved, source })
  }
  // รหัสเดียวแต่ API ไม่ใช้ (เป็นเงิน/ไม่รู้จัก)
  const invalidGold = checkColor && codes.length === 1 && !fromMaterial
  if (invalidGold) result.warnings.push({ code: 'invalidGold' })
  if (checkColor && codes.length === 0) result.warnings.push({ code: 'noGold' })
  if (checkColor && codes.length > 1) result.warnings.push({ code: 'multiGold' })

  if (saved && (colorConflict || codes.length !== 1 || invalidGold)) {
    result.consequences.push({ code: 'savedColor', color: saved, source })
  }

  if (!colorConflict && fromMaterial && planColor && fromMaterial.key !== planColor.key) {
    result.info = { color: fromMaterial, planColor }
  }

  applyExistingSku(result, { row, sku, saved, planGoldSize, masterGold })
  return result
}

// % ที่ไม่ใช่รูปแบบ K (เช่น Silver, N/A) เทียบจากค่าดิบ
const karatKey = (value) =>
  /^\s*\d+\s*K?\s*$/i.test(value) ? normalizeKarat(value) || upper(value) : upper(value)

// รหัสที่มี SKU อยู่แล้ว API ไม่แก้สี/% ของ SKU -- สินค้าในคลังจะแสดงตามรหัสเดิม
function applyExistingSku(result, { row, sku, saved, planGoldSize, masterGold }) {
  if (!sku) return
  const checkColor = masterGold.length > 0
  const color = toColor(sku.productionType, masterGold)
  const size = String(sku.productionTypeSize ?? '').trim()
  const planSize = String(planGoldSize ?? '').trim()
  const sameColor = !!color && !!saved && color.key === saved.key
  const sameSize = !!size && !!planSize && karatKey(size) === karatKey(planSize)

  // ข้อความ "จะบันทึกเป็น" คงไว้เฉพาะเมื่อตรงกับค่าของ SKU จริง
  result.consequences = result.consequences.filter(
    (c) => !(c.code === 'savedColor' && !sameColor) && !(c.code === 'savedSize' && !sameSize)
  )
  if (!sameColor) result.info = null

  const productNumber = row.productNumber
  const colorDiff = !!color && !!saved && !sameColor
  const sizeDiff = !!size && !!planSize && !sameSize
  if (colorDiff || sizeDiff) {
    const shownSize = normalizeKarat(size) && karatKey(size) === normalizeKarat(size)
    const detail = { color, size: shownSize ? normalizeKarat(size) : size }
    result.warnings.push({
      code: 'skuExists',
      productNumber,
      ...detail,
      receivedColor: saved,
      receivedSize: normalizeKarat(planSize) || planSize
    })
    result.consequences.push({ code: 'skuKeeps', ...detail })
  }
  if ((checkColor && !color) || !size) {
    result.warnings.push({ code: 'skuMissing', productNumber })
    result.consequences.push({ code: 'skuMissingKeeps' })
  }
}

// แปลงผลตรวจเป็นข้อความตามภาษาที่ใช้อยู่
export function formatGoldResult(t, locale, result) {
  const colorText = (color) =>
    []
      .concat(color || [])
      .map((c) => (locale === 'th' ? c.nameTh : c.nameEn))
      .join('/')

  const text = (item) => {
    const params = { ...item }
    for (const field of ['color', 'nameColor', 'lotColor', 'planColor']) {
      if (params[field]) params[field] = colorText(params[field])
    }
    if (params.source) params.source = t(`${KEY_PREFIX}.source.${params.source}`)
    if (['lot', 'skuExists', 'skuKeeps'].includes(item.code)) {
      params.detail = [colorText(item.color), item.size].filter(Boolean).join(' ')
      params.received = [colorText(item.receivedColor), item.receivedSize].filter(Boolean).join(' ')
    }
    return t(`${KEY_PREFIX}.${item.code}`, params)
  }

  return {
    warnings: result.warnings.map(text),
    consequences: result.consequences.map(text),
    info: result.info ? text({ code: 'info', ...result.info }) : ''
  }
}
