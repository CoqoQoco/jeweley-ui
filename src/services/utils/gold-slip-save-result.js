import escape from 'lodash/escape'
import { success, warning } from '@/services/alert/sweetAlerts.js'

const KEY = 'view.production.planGold.saveWarning'

const planLabel = (plan) =>
  escape(plan.wo ? `${plan.wo}-${plan.woNumber}` : plan.woText ?? String(plan.id))

// คืน html ของคำเตือน หรือ null เมื่อไม่มีเรื่องต้องเตือน (รวม response รุ่นเดิมที่เป็น string "success")
export function buildGoldSlipWarning(res, t) {
  const melted = res?.meltedPlans ?? []
  const failed = res?.transferFailedPlans ?? []
  if (!melted.length && !failed.length) return null

  const parts = [`<div>${t(`${KEY}.savedNote`)}</div>`]

  if (melted.length) {
    parts.push(
      `<div class="mt-3"><strong>${t(`${KEY}.meltedHeading`, {
        count: melted.length
      })}</strong></div>`,
      `<div>${melted.map(planLabel).join(', ')}</div>`
    )
  }

  if (failed.length) {
    // สาเหตุเดียวกันรวมบรรทัดเดียว กันรายการยาวเกินจอ
    const byReason = new Map()
    failed.forEach((plan) => {
      const reason = plan.message ?? ''
      byReason.set(reason, [...(byReason.get(reason) ?? []), planLabel(plan)])
    })
    parts.push(
      `<div class="mt-3"><strong>${t(`${KEY}.transferFailedHeading`, {
        count: failed.length
      })}</strong></div>`,
      ...[...byReason].map(
        ([reason, plans]) => `<div>${plans.join(', ')}${reason ? ` : ${escape(reason)}` : ''}</div>`
      )
    )
  }

  return `<div class="text-left">${parts.join('')}</div>`
}

export function showGoldSlipSaved(res, t, callback) {
  const html = buildGoldSlipWarning(res, t)
  if (html) warning(html, t(`${KEY}.title`), callback)
  else success(null, null, callback)
}
