// แปลง productionPlanId "wo-woNumber" ของรายการในใบเป็นแผน (ไม่มี id) — แยกที่ขีดตัวสุดท้ายเพราะ wo มีขีดได้
export function planFromProductionPlanId(productionPlanId) {
  const text = String(productionPlanId ?? '').trim()
  const dash = text.lastIndexOf('-')
  if (dash <= 0 || dash === text.length - 1) return null
  return {
    wo: text.slice(0, dash),
    woNumber: text.slice(dash + 1),
    woText: text.replace(/-/g, '')
  }
}

export function hasSelectedPlan(row) {
  const plan = row?.productionPlan
  if (!plan || typeof plan !== 'object') return false
  return Number(plan.id) > 0 || (!!plan.wo && !!plan.woNumber)
}

export function findMissingPlanRows(items) {
  return (items || []).filter((row) => !hasSelectedPlan(row))
}

export function focusFirstInvalidWo() {
  const input = document.querySelector('.p-autocomplete.cell-invalid input')
  if (!input) return
  input.scrollIntoView({ block: 'center' })
  input.focus()
}
