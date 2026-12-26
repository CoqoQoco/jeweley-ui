export const PLAN_STATUS_COMPLETED = 100
export const PLAN_STATUS_MELTED = 500

// ชื่อช่องตรงกับ request ของ ProductionPlan/ProductionPlanUpdateHeader และ changes[].field
export const HEADER_FIELDS = [
  'mold',
  'requestDate',
  'customerNumber',
  'customerType',
  'productName',
  'productNumber',
  'productType',
  'productQty',
  'productQtyUnit',
  'productDetail',
  'remark',
  'gold',
  'goldSize'
]

export function buildForm(plan) {
  const form = { id: plan?.id ?? null, wo: plan?.wo ?? null, woNumber: plan?.woNumber ?? null }
  HEADER_FIELDS.forEach((key) => {
    form[key] = plan?.[key] ?? null
  })
  form.requestDate = plan?.requestDate ? new Date(plan.requestDate) : null
  return form
}

const sameValue = (a, b) =>
  a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b

// ข้อมูลใบเปลี่ยนระหว่างเปิดฟอร์ม: เติมเฉพาะช่องที่ผู้ใช้ยังไม่แตะ
export function mergeUntouched(form, original, next) {
  if (original.id !== null && original.id !== next.id) return { ...next }
  const merged = { ...next }
  HEADER_FIELDS.forEach((key) => {
    if (!sameValue(form[key], original[key])) merged[key] = form[key]
  })
  return merged
}

// ค่าเดิมที่ไม่อยู่ใน master (หรือ master ยังไม่มา) ต้องยังเลือกค้างและส่งกลับได้
export function withCurrentOption(options, value, key) {
  const list = options ?? []
  if (!value || list.some((item) => item[key] === value)) return list
  return [...list, { [key]: value, description: value }]
}
