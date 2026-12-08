export function hasSelectedPlan(row) {
  const plan = row?.productionPlan
  return !!plan && typeof plan === 'object' && Number(plan.id) > 0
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
