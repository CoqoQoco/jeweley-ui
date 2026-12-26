/**
 * money.js
 * ตัวกลางเดียวของระบบสำหรับปัดเศษเงินในเอกสารขาย (ใบเสนอราคา / ใบสั่งขาย / ใบแจ้งหนี้ ฯลฯ)
 *
 * เกณฑ์กลาง (ให้ตรงกับเครื่องคิดเลข): ไม่ปัดเศษระหว่างทางเลยสักจุด — ราคาต่อชิ้น ยอดต่อแถว
 * F.O.B ส่วนลดพิเศษ ส่วนเพิ่ม ค่าขนส่ง VAT คิดเต็มความละเอียดหมด แล้วปัดครั้งเดียวที่ยอดสุดท้าย
 * (grand total / C.I.F) เป็นทศนิยม 2 ตำแหน่งแบบ half-up away-from-zero — ใช้เกณฑ์เดียวกันทั้ง
 * สกุลต่างประเทศและ THB ไม่มีการปัดเป็นจำนวนเต็มอีกต่อไป และไม่มีบรรทัด ROUNDING บนเอกสาร
 *
 * ห้าม import อะไรจาก decimal.js ในไฟล์นี้เด็ดขาด (กัน circular import) —
 * decimal.js เป็นฝ่าย import/re-export จากไฟล์นี้แทน
 */

/**
 * true เมื่อสกุลเงินไม่ใช่ THB
 * @param {string} unit - รหัสสกุลเงิน
 * @returns {boolean}
 */
export function isForeignCurrency(unit) {
  return String(unit || '').trim().toUpperCase() !== 'THB'
}

/**
 * จำนวนตำแหน่งทศนิยมของเอกสาร — เดี๋ยวนี้คงที่ 2 ตำแหน่งเสมอ ไม่ว่าสกุลเงินใด (สกุลเงินไม่มีผล
 * ต่อความละเอียดอีกต่อไป) เก็บ signature (currencyUnit) ไว้เพื่อ backward compat กับผู้เรียกเดิม
 * @param {string} currencyUnit - ไม่ใช้แล้ว เก็บไว้เพื่อ compat
 * @returns {number}
 */
// eslint-disable-next-line no-unused-vars
export function moneyDecimals(currencyUnit) {
  return 2
}

/**
 * ปัดครึ่งขึ้นแบบ away-from-zero (เศษ < 0.5 ปัดทิ้ง, เศษ >= 0.5 ปัดขึ้น) ตามจำนวนตำแหน่งที่ระบุ
 *
 * ห้ามใช้ `Math.round(v * 100) / 100` ตรงๆ เพราะ JS มีบั๊กทศนิยม เช่น 1.005 * 100 ได้
 * 100.49999999999999 แล้วปัดผิดทิศ — ใช้เทคนิค "ต่อ string exponent" (num.toString() + 'eN')
 * แทนการคูณลอยตัวตรงๆ กัน drift นี้ (แบบเดียวกับ ceilMoney ใน mobile/pos/index-view.vue)
 *
 * รองรับค่าติดลบแบบ away-from-zero (แยกเครื่องหมายออกก่อนปัดค่าสัมบูรณ์ แล้วค่อยใส่เครื่องหมายกลับ)
 * ค่าที่ไม่ใช่ตัวเลขให้คืน 0
 *
 * @param {number|string} value
 * @param {number} decimals - default 0
 * @returns {number}
 */
export function roundHalfUp(value, decimals = 0) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  if (num === 0) return 0

  const sign = num < 0 ? -1 : 1
  const abs = Math.abs(num)

  const str = abs.toString()
  const factor = Math.pow(10, decimals)
  const scaled = /e/i.test(str) ? abs * factor : Number(`${str}e${decimals}`)
  const roundedScaled = Math.round(scaled)

  return sign * (roundedScaled / factor)
}

/**
 * ปัดเงินเป็นทศนิยม 2 ตำแหน่งเสมอ (currencyUnit ไม่มีผลต่อความละเอียดอีกต่อไป เก็บ signature
 * ไว้เพื่อ backward compat กับผู้เรียกเดิม)
 * @param {number|string} value
 * @param {string} currencyUnit - ไม่ใช้แล้ว เก็บไว้เพื่อ compat
 * @returns {number}
 */
// eslint-disable-next-line no-unused-vars
export function roundMoney(value, currencyUnit) {
  return roundHalfUp(value, 2)
}

/**
 * ราคาต่อชิ้นหลังหักส่วนลด แปลงสกุล — คืนค่าดิบ "ไม่ปัด" เพื่อให้คำนวณต่อได้ตรงกับเครื่องคิดเลข
 * เป๊ะทุกขั้น จุดปัดเศษเดียวของทั้งระบบอยู่ที่ grandTotalRounded ใน computeDocumentTotals เท่านั้น
 * @param {Object} item - { appraisalPrice, discountPercent }
 * @param {number} currencyRate
 * @param {string} currencyUnit - ไม่ใช้แล้ว เก็บไว้เพื่อ compat
 * @returns {number}
 */
// eslint-disable-next-line no-unused-vars
export function convertedUnitPrice(item, currencyRate, currencyUnit) {
  return (
    ((Number(item?.appraisalPrice) || 0) * (1 - (Number(item?.discountPercent) || 0) / 100)) /
    (Number(currencyRate) || 1)
  )
}

/**
 * ยอดต่อแถว = convertedUnitPrice (ดิบ ไม่ปัด) × qty — ไม่ปัดเศษระหว่างทาง
 * @param {Object} item - { appraisalPrice, discountPercent, qty }
 * @param {number} currencyRate
 * @param {string} currencyUnit
 * @returns {number}
 */
export function lineAmount(item, currencyRate, currencyUnit) {
  return convertedUnitPrice(item, currencyRate, currencyUnit) * (Number(item?.qty) || 0)
}

/**
 * คิดยอดรวมทั้งใบเอกสารขาย
 *
 * หัวใจสำคัญ (มาตรฐานใหม่ — ตรงกับเครื่องคิดเลข): ไม่ปัดเศษระหว่างทางเลยสักจุด ราคาต่อชิ้น
 * ยอดต่อแถว (lineAmount), subTotal, ส่วนลดพิเศษ, ส่วนเพิ่มพิเศษ, ค่าขนส่ง และ VAT ทุกตัวคิดด้วย
 * ค่าดิบเต็มความละเอียด แล้วบวกกันเป็น grandTotalRaw — จุดปัดเศษจุดเดียวของทั้งระบบคือ
 * grandTotalRounded (ปัดครึ่งขึ้น away-from-zero เป็นทศนิยม 2 ตำแหน่ง) เท่านั้น
 *
 * roundingAdjustment คงค่า 0 เสมอ (เลิกใช้บรรทัด ROUNDING บนเอกสารแล้ว) เก็บ key ไว้เพื่อ
 * backward compat กับโค้ดที่ยัง destructure ค่านี้อยู่
 *
 * @param {Object} options
 * @param {Array} options.items
 * @param {number} options.currencyRate
 * @param {string} options.currencyUnit
 * @param {number} [options.specialDiscount=0]
 * @param {number} [options.specialAddition=0]
 * @param {number} [options.freight=0]
 * @param {number} [options.vatPercent=0]
 * @returns {{
 *   subTotal: number,
 *   specialDiscount: number,
 *   specialAddition: number,
 *   freight: number,
 *   afterSpecial: number,
 *   vatAmount: number,
 *   grandTotalRaw: number,
 *   grandTotalRounded: number,
 *   roundingAdjustment: number
 * }}
 */
export function computeDocumentTotals({
  items,
  currencyRate,
  currencyUnit,
  specialDiscount = 0,
  specialAddition = 0,
  freight = 0,
  vatPercent = 0
} = {}) {
  const list = Array.isArray(items) ? items : []

  const subTotal = list.reduce(
    (sum, item) => sum + lineAmount(item, currencyRate, currencyUnit),
    0
  )

  const rawSpecialDiscount = Number(specialDiscount) || 0
  const rawSpecialAddition = Number(specialAddition) || 0
  const rawFreight = Number(freight) || 0

  const afterSpecial = subTotal - rawSpecialDiscount + rawSpecialAddition + rawFreight
  const vatAmount = (afterSpecial * (Number(vatPercent) || 0)) / 100
  const grandTotalRaw = afterSpecial + vatAmount
  const grandTotalRounded = roundHalfUp(grandTotalRaw, 2)
  const roundingAdjustment = 0

  return {
    subTotal,
    specialDiscount: rawSpecialDiscount,
    specialAddition: rawSpecialAddition,
    freight: rawFreight,
    afterSpecial,
    vatAmount,
    grandTotalRaw,
    grandTotalRounded,
    roundingAdjustment
  }
}

/**
 * VAT ที่ใช้ถอดราคา invoice THB ที่ "ราคารวม VAT แล้ว" (flag vatIncluded) — ต้องตรงกับ API (MathHelper)
 */
export const VAT_INCLUDED_PERCENT = 7

/**
 * ปัดครึ่งขึ้น 2 ตำแหน่ง หลังปัด 6 ตำแหน่งก่อน — ต้องตรง MathHelper.Round2 ฝั่ง API ทุกบิต
 * (ใช้ใน invoice ที่ vatIncluded เท่านั้น ที่ปัดทีละแถว)
 * @param {number|string} value
 * @returns {number}
 */
export function round2(value) {
  return roundHalfUp(roundHalfUp(value, 6), 2)
}

/**
 * ราคาต่อชิ้นหลังหักส่วนลด ถอด VAT แล้ว ปัด 2 ตำแหน่ง (invoice vatIncluded)
 * @param {Object} item - { appraisalPrice, discountPercent }
 * @param {number} [vatPercent=7]
 * @returns {number}
 */
export function vatIncludedUnitEx(item, vatPercent = VAT_INCLUDED_PERCENT) {
  const net = (Number(item?.appraisalPrice) || 0) * (1 - (Number(item?.discountPercent) || 0) / 100)
  return round2(net / (1 + vatPercent / 100))
}

/**
 * ยอดต่อแถวของ invoice vatIncluded = round2(unitEx × qty)
 * @param {Object} item - { appraisalPrice, discountPercent, qty }
 * @param {number} [vatPercent=7]
 * @returns {number}
 */
export function vatIncludedRowEx(item, vatPercent = VAT_INCLUDED_PERCENT) {
  return round2(vatIncludedUnitEx(item, vatPercent) * (Number(item?.qty) || 0))
}

/**
 * invoice ใหม่จะถูก server ตั้งเป็น vatIncluded เมื่อ THB && vat == 0 && currencyRate == 1 (POS และ INVM ไม่ผ่านทางนี้)
 * สกุลว่าง = ไม่ใช่ THB (เหมือน server) · currencyRate ไม่ส่งมา = 1
 * ต้องแก้คู่กับ jewelry-api InvoiceService.Create (เงื่อนไข vatIncluded) เสมอ — ห้ามแก้ฝั่งเดียว
 * @param {{ currencyUnit?: string, currencyRate?: number|string, vat?: number|string }} header
 * @returns {boolean}
 */
export function willBeVatIncluded(header) {
  const rawRate = header?.currencyRate
  const rate = rawRate === undefined || rawRate === null || rawRate === '' ? 1 : Number(rawRate)
  return !isForeignCurrency(header?.currencyUnit) && (Number(header?.vat) || 0) === 0 && rate === 1
}

/**
 * ยอดรวมของ invoice — vatIncluded ใช้กติกาถอด VAT ทีละแถว (ตรง MathHelper.ComputeInvoiceTotalsVatIncluded)
 * ไม่งั้นใช้ computeDocumentTotals เดิม
 *
 * ผลลัพธ์ vatIncluded: subTotal = Σ แถว ex-VAT (ก่อน special), specialDiscount/specialAddition/freight = ex-VAT
 * (ตัวเลขที่ลงบัญชี — specialDiscountIncl ฯลฯ คือค่าที่กรอก/รวม VAT), vatAmount = VAT, grandTotalRounded = ยอดรวมทั้งสิ้น
 *
 * @param {Array} items - { appraisalPrice, discountPercent, qty }
 * @param {Object} header - { vatIncluded, currencyRate, currencyUnit, specialDiscount, specialAddition, freight | freightAndInsurance, vatPercent }
 */
export function computeInvoiceTotals(items, header = {}) {
  const freightInput = header.freight ?? header.freightAndInsurance ?? 0
  if (!header.vatIncluded) {
    return {
      ...computeDocumentTotals({
        items,
        currencyRate: header.currencyRate,
        currencyUnit: header.currencyUnit,
        specialDiscount: header.specialDiscount,
        specialAddition: header.specialAddition,
        freight: freightInput,
        vatPercent: header.vatPercent
      }),
      vatIncluded: false
    }
  }

  const list = Array.isArray(items) ? items : []
  const pct = VAT_INCLUDED_PERCENT
  const divisor = 1 + pct / 100
  const specialDiscountIncl = Number(header.specialDiscount) || 0
  const specialAdditionIncl = Number(header.specialAddition) || 0
  const freightIncl = Number(freightInput) || 0

  const subTotal = round2(list.reduce((sum, item) => sum + vatIncludedRowEx(item, pct), 0))
  const specialDiscount = round2(specialDiscountIncl / divisor)
  const specialAddition = round2(specialAdditionIncl / divisor)
  const freight = round2(freightIncl / divisor)
  const afterSpecial = round2(subTotal - specialDiscount + specialAddition + freight)
  const vatAmount = round2(afterSpecial * (pct / 100))
  const grandTotal = round2(afterSpecial + vatAmount)

  return {
    subTotal,
    specialDiscount,
    specialAddition,
    freight,
    specialDiscountIncl,
    specialAdditionIncl,
    freightIncl,
    afterSpecial,
    vatPercent: pct,
    vatAmount,
    grandTotalRaw: grandTotal,
    grandTotalRounded: grandTotal,
    roundingAdjustment: 0,
    vatIncluded: true
  }
}

const PRICE_MODES = ['tag', 'addVat', 'subVat']

function safePercent(value, fallback) {
  if (value === '' || value === null || value === undefined) return fallback
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : fallback
}

/**
 * ตัวเลือกราคา/VAT ตั้งต้นของใบแจ้งหนี้ A4 — ให้ผลตรงกับ computeInvoiceTotals ของใบ
 * @param {{ vatIncluded?: boolean, vatPercent?: number|string }} header
 */
export function defaultInvoicePriceOptions(header = {}) {
  if (header.vatIncluded) {
    return { unitPriceMode: 'subVat', unitVatPercent: VAT_INCLUDED_PERCENT, showVat: true, summaryVatPercent: VAT_INCLUDED_PERCENT }
  }
  const vat = safePercent(header.vatPercent, 0)
  return {
    unitPriceMode: 'tag',
    unitVatPercent: VAT_INCLUDED_PERCENT,
    showVat: vat > 0,
    summaryVatPercent: vat > 0 ? vat : VAT_INCLUDED_PERCENT
  }
}

/**
 * ราคาต่อชิ้น / ยอดต่อแถว / ยอดรวมของใบแจ้งหนี้พิมพ์ ตามตัวเลือกราคา/VAT
 * ไม่ส่งตัวเลือก หรือส่งเท่ากับค่าตั้งต้นของใบ = ใช้สูตรเดิมของใบ (computeInvoiceTotals)
 *
 * @param {Array} items - { appraisalPrice, discountPercent, qty }
 * @param {Object} header - เหมือน computeInvoiceTotals
 * @param {{ unitPriceMode?: string, unitVatPercent?: number|string, showVat?: boolean, summaryVatPercent?: number|string }} [options]
 * @returns {{ options: Object, unit: Function, row: Function, totals: Object }} totals.vatPercent = % ที่ใช้จริง (0 = ไม่มี VAT)
 */
export function computeInvoicePricing(items, header = {}, options = null) {
  const defaults = defaultInvoicePriceOptions(header)
  const unitPriceMode = PRICE_MODES.includes(options?.unitPriceMode) ? options.unitPriceMode : defaults.unitPriceMode
  const showVat = options?.showVat === undefined ? defaults.showVat : !!options.showVat
  const summaryVatPercent = safePercent(options?.summaryVatPercent, defaults.summaryVatPercent)
  const isUnitVatLocked = !!header.vatIncluded && unitPriceMode === 'subVat'
  const unitVatPercent = isUnitVatLocked
    ? VAT_INCLUDED_PERCENT
    : safePercent(options?.unitVatPercent, defaults.unitVatPercent)
  const effective = { unitPriceMode, unitVatPercent, showVat, summaryVatPercent }
  const vatPercent = showVat ? summaryVatPercent : 0

  const plainUnit = (item) => convertedUnitPrice(item, header.currencyRate, header.currencyUnit)
  const plainRow = (item) => lineAmount(item, header.currencyRate, header.currencyUnit)

  const isDefault =
    !options ||
    (unitPriceMode === defaults.unitPriceMode &&
      (unitPriceMode === 'tag' || unitVatPercent === defaults.unitVatPercent) &&
      showVat === defaults.showVat &&
      (!showVat || summaryVatPercent === defaults.summaryVatPercent))

  if (isDefault) {
    const totals = computeInvoiceTotals(items, header)
    return {
      options: defaults,
      unit: header.vatIncluded ? (item) => vatIncludedUnitEx(item) : plainUnit,
      row: header.vatIncluded ? (item) => vatIncludedRowEx(item) : plainRow,
      totals: header.vatIncluded ? totals : { ...totals, vatPercent: Number(header.vatPercent) || 0 }
    }
  }

  const freightInput = header.freight ?? header.freightAndInsurance ?? 0

  if (unitPriceMode === 'tag') {
    const totals = computeDocumentTotals({
      items,
      currencyRate: header.currencyRate,
      currencyUnit: header.currencyUnit,
      specialDiscount: header.specialDiscount,
      specialAddition: header.specialAddition,
      freight: freightInput,
      vatPercent
    })
    return { options: effective, unit: plainUnit, row: plainRow, totals: { ...totals, vatPercent, vatIncluded: false } }
  }

  if (isUnitVatLocked) {
    const base = computeInvoiceTotals(items, header)
    const vatAmount = round2(base.afterSpecial * (vatPercent / 100))
    const grandTotal = round2(base.afterSpecial + vatAmount)
    return {
      options: effective,
      unit: (item) => vatIncludedUnitEx(item),
      row: (item) => vatIncludedRowEx(item),
      totals: { ...base, vatPercent, vatAmount, grandTotalRaw: grandTotal, grandTotalRounded: grandTotal }
    }
  }

  const factor = 1 + unitVatPercent / 100
  const adjust = (value) => (unitPriceMode === 'addVat' ? value * factor : value / factor)
  const unit = (item) => round2(adjust(plainUnit(item)))
  const row = (item) => round2(unit(item) * (Number(item?.qty) || 0))

  const list = Array.isArray(items) ? items : []
  const subTotal = round2(list.reduce((sum, item) => sum + row(item), 0))
  const specialDiscount = round2(adjust(Number(header.specialDiscount) || 0))
  const specialAddition = round2(adjust(Number(header.specialAddition) || 0))
  const freight = round2(adjust(Number(freightInput) || 0))
  const afterSpecial = round2(subTotal - specialDiscount + specialAddition + freight)
  const vatAmount = round2(afterSpecial * (vatPercent / 100))
  const grandTotal = round2(afterSpecial + vatAmount)

  return {
    options: effective,
    unit,
    row,
    totals: {
      subTotal,
      specialDiscount,
      specialAddition,
      freight,
      afterSpecial,
      vatPercent,
      vatAmount,
      grandTotalRaw: grandTotal,
      grandTotalRounded: grandTotal,
      roundingAdjustment: 0,
      vatIncluded: false
    }
  }
}

/**
 * แปลงยอดเงินเอกสารเป็น string ทศนิยม 2 ตำแหน่งพร้อม thousand separator เสมอ
 * (ใช้แสดงผลบนตารางเอกสารขาย — สกุลต่างประเทศแสดง 2 ตำแหน่งเหมือน THB ตามมาตรฐานใหม่)
 * ค่าที่ไม่ใช่ตัวเลขให้เป็น '0.00'
 * @param {number|string} value
 * @param {string} [locale='th-TH']
 * @returns {string}
 */
export function formatDocumentMoney(value, locale = 'th-TH') {
  const num = Number(value)
  if (!Number.isFinite(num)) return (0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return num.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
