const P = 'view.stock.product'

// registry ช่องค้นสต็อก: key -> { type, labelKey, placeholder | placeholderKey, source }
// source = ชื่อ options ที่ StockSearchFields เป็นคนสร้าง (ดู computed optionsBySource)
export const STOCK_SEARCH_FIELDS = {
  stockNumber: { type: 'input', labelKey: `${P}.stockNumberNew`, placeholder: 'EX: DK-2502-00X' },
  stockNumberOrigin: { type: 'input', labelKey: `${P}.stockNumberOld`, placeholder: 'EX: A0211XX' },
  productNumber: { type: 'input', labelKey: `${P}.productNumber`, placeholder: 'EX: R08X50XXXL' },
  locationCodes: {
    type: 'multiselect',
    labelKey: `${P}.locationFilterLabel`,
    placeholderKey: `${P}.locationFilterLabel`,
    source: 'location',
    optionLabel: 'label',
    optionValue: 'value'
  },
  priceStatus: {
    type: 'dropdown',
    labelKey: `${P}.quickPrice.filterPriceStatus`,
    placeholderKey: 'common.label.all',
    source: 'priceStatus',
    optionLabel: 'description',
    optionValue: 'value'
  },
  productType: {
    type: 'multiselect',
    labelKey: `${P}.productType`,
    source: 'productType',
    optionLabel: 'description',
    optionValue: 'code'
  },
  gold: {
    type: 'multiselect',
    labelKey: `${P}.goldColor`,
    source: 'gold',
    optionLabel: 'nameTh',
    optionValue: 'nameEn'
  },
  goldSize: {
    type: 'multiselect',
    labelKey: `${P}.goldType`,
    source: 'goldSize',
    optionLabel: 'nameTh',
    optionValue: 'nameEn'
  },
  materials: {
    type: 'multiselect',
    labelKey: `${P}.materialLabel`,
    placeholderKey: `${P}.materialPlaceholder`,
    source: 'materials',
    optionLabel: 'label',
    optionValue: 'value'
  },
  priceRange: { type: 'range', labelKey: `${P}.priceRangeLabel`, formKeys: ['priceMin', 'priceMax'] },
  receiptType: {
    type: 'multiselect',
    labelKey: `${P}.receiptType`,
    source: 'receiptType',
    optionLabel: 'description',
    optionValue: 'value'
  },
  mold: { type: 'input', labelKey: `${P}.mold`, placeholder: 'EX: CN-2400XX' },
  productNameEn: { type: 'input', labelKey: `${P}.productNameEn`, placeholder: 'EX: Gold Ring #66' },
  productNameTh: {
    type: 'input',
    labelKey: `${P}.productNameTh`,
    placeholderKey: `${P}.placeholderProductNameTh`
  },
  woText: { type: 'input', labelKey: `${P}.wo`, placeholderKey: `${P}.woPlaceholder`, exactKey: 'woTextExact' },
  size: { type: 'input', labelKey: `${P}.size`, placeholder: 'EX: #66' },
  receiptNumber: { type: 'input', labelKey: `${P}.receiptNumber`, placeholder: 'EX: RC2502XX' },
  keyword: { type: 'input', labelKey: `${P}.keyword`, placeholderKey: `${P}.keywordPlaceholder` },
  hasCostDetail: {
    type: 'dropdown',
    labelKey: `${P}.costStatus`,
    placeholderKey: 'common.label.all',
    source: 'costDetail',
    optionLabel: 'description',
    optionValue: 'value'
  },
  tagStatus: {
    type: 'dropdown',
    labelKey: `${P}.tag.filterLabel`,
    placeholderKey: 'common.label.all',
    source: 'tagStatus',
    optionLabel: 'description',
    optionValue: 'value',
    permission: 'rfidView'
  },
  pieceStatus: {
    type: 'dropdown',
    labelKey: `${P}.pieceStatus`,
    placeholderKey: 'common.label.all',
    source: 'pieceStatus',
    optionLabel: 'description',
    optionValue: 'value'
  }
}

export const createStockSearchForm = (overrides = {}) => ({
  receiptType: null,
  stockNumber: null,
  stockNumberOrigin: null,
  mold: null,
  productNumber: null,
  productNameEn: null,
  productNameTh: null,
  woText: null,
  woTextExact: true,
  receiptNumber: null,
  keyword: null,
  size: null,
  productType: [],
  gold: null,
  goldSize: null,
  hasCostDetail: null,
  pieceStatus: null,
  priceStatus: null,
  locationCodes: [],
  materials: [],
  materialMatch: 'all',
  priceMin: null,
  priceMax: null,
  tagStatus: null,
  ...overrides
})

// ค้นเลขแผนผลิตแบบตรงตัวแล้วได้ 0 รายการ (ต้องมี response สำเร็จ — error ไม่นับ)
// โหมดอ่านแท็ก RFID (form.pieces) ยิงค้นซ้ำเรื่อยๆ จึงไม่แสดง
export const shouldShowWoExactHint = (form, res) =>
  !!(!form?.pieces && res && !res.total && String(form?.woText ?? '').trim() && form?.woTextExact)

const isBlank = (val) => val === null || val === undefined || val === ''

const isFieldActive = (form, key) => {
  if (key === 'priceRange') return !isBlank(form.priceMin) || !isBlank(form.priceMax)
  const val = form[key]
  if (Array.isArray(val)) return val.length > 0
  if (key === 'hasCostDetail') return !isBlank(val)
  return !!val
}

// นับตัวกรองที่ใช้อยู่ตาม keys ที่ส่งมา (woTextExact ไม่นับเอง)
export const countActiveFilters = (form, keys) => {
  if (!form) return 0
  return keys.filter((key) => isFieldActive(form, key)).length
}
