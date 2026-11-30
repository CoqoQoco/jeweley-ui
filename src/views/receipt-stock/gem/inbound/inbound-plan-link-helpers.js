export const RETURN_TYPE = 3

const LINKABLE = ['LINK_FULL', 'LINK_PARTIAL']

const ISSUE_KEYS = {
  NOT_FOUND: 'planIssueNotFound',
  COMPLETED: 'planIssueCompleted',
  NOT_RETURN_TYPE: 'planIssueNotReturnType',
  NO_JOB_REF: 'planIssueNoJobRef'
}

const RESULT_KEYS = {
  NO_ROW: 'resultNoRow',
  MULTIPLE_ROWS: 'resultMultipleRows',
  OVER_ROW: 'resultOverRow',
  PAIR_MISMATCH: 'resultPairMismatch'
}

export function canPreview(form) {
  if (!form || Number(form.type) !== RETURN_TYPE) return false
  if (!String(form.poOrJob || '').trim()) return false
  return Array.isArray(form.gems) && form.gems.length > 0
}

export function buildPreviewRequest(form) {
  return {
    type: form.type,
    jobNoOrPO: String(form.poOrJob).trim(),
    gems: form.gems.map((g) => ({
      code: g.code,
      receiveQty: Number(g.receiveQty) || 0,
      receiveQtyWeight: Number(g.receiveQtyWeight) || 0
    }))
  }
}

export function isLinkable(item) {
  return !!item && LINKABLE.includes(item.result)
}

export function linkableItems(preview) {
  if (!preview || preview.planIssue || !preview.plan) return []
  return (preview.items || []).filter(isLinkable)
}

export function skippedItems(preview) {
  if (!preview || preview.planIssue || !preview.plan) return []
  return (preview.items || []).filter((i) => !isLinkable(i))
}

export function buildExpectedLinks(preview) {
  return linkableItems(preview).map((i) => ({
    itemNo: i.itemNo,
    code: i.code,
    expectedQty: i.rowQty,
    expectedWeight: i.rowWeight
  }))
}

export function planIssueKey(preview) {
  if (!preview || !preview.planIssue) return null
  return ISSUE_KEYS[preview.planIssue] || null
}

export function resultKey(item) {
  return (item && RESULT_KEYS[item.result]) || null
}

export function buildLinkFields(checked, preview) {
  if (!checked) return {}
  const expectedLinks = buildExpectedLinks(preview)
  if (!expectedLinks.length) return {}
  return { linkPlan: true, expectedLinks }
}

export function planLabel(plan) {
  if (!plan) return ''
  return plan.woNumber ? `${plan.wo}-${plan.woNumber}` : String(plan.wo || '')
}
