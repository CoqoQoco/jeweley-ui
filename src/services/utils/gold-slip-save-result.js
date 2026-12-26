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

  // แต่ละกลุ่ม: หัวข้อ + รายการ + บรรทัดแนะนำว่าต้องทำอะไรต่อ
  const addGroup = (heading, lines, hint) =>
    parts.push(
      `<div class="mt-3"><strong>${heading}</strong></div>`,
      ...lines.map((line) => `<div>• ${line}</div>`),
      `<div>${hint}</div>`
    )

  if (melted.length) {
    addGroup(
      t(`${KEY}.meltedHeading`, { count: melted.length }),
      [melted.map(planLabel).join(', ')],
      t(`${KEY}.meltedHint`)
    )
  }

  if (failed.length) {
    // สาเหตุเดียวกันรวมบรรทัดเดียว กันรายการยาวเกินจอ
    const byReason = new Map()
    failed.forEach((plan) => {
      const reason = plan.message ?? ''
      byReason.set(reason, [...(byReason.get(reason) ?? []), planLabel(plan)])
    })
    addGroup(
      t(`${KEY}.transferFailedHeading`, { count: failed.length }),
      [...byReason].map(
        ([reason, plans]) => `${plans.join(', ')}${reason ? ` : ${escape(reason)}` : ''}`
      ),
      t(`${KEY}.transferFailedHint`)
    )
  }

  return `<div class="text-left">${parts.join('')}</div>`
}

export function showGoldSlipSaved(res, t, callback) {
  const html = buildGoldSlipWarning(res, t)
  if (html) warning(html, t(`${KEY}.title`), callback)
  else success(null, null, callback)
}
