import { describe, it, expect, vi, beforeEach } from 'vitest'
import { success, warning } from '@/services/alert/sweetAlerts.js'
import { buildGoldSlipWarning, showGoldSlipSaved } from './gold-slip-save-result.js'

vi.mock('@/services/alert/sweetAlerts.js', () => ({ success: vi.fn(), warning: vi.fn() }))

const t = (key, params) => `${key.split('.').pop()}${params ? `(${params.count})` : ''}`
const plan = (wo, woNumber, extra) => ({
  id: 1,
  wo,
  woNumber,
  woText: `${wo}${woNumber}`,
  ...extra
})

describe('gold-slip-save-result', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([
    ['response รุ่นเดิม', 'success'],
    ['array ว่าง', { message: 'success', meltedPlans: [], transferFailedPlans: [] }]
  ])('%s → success เหมือนเดิม ไม่เตือน', (_, res) => {
    const callback = vi.fn()
    showGoldSlipSaved(res, t, callback)
    expect(success).toHaveBeenCalledWith(null, null, callback)
    expect(warning).not.toHaveBeenCalled()
  })

  it('มีเรื่องเตือน → warning กล่องเดียว พร้อม callback ไม่ขึ้น success', () => {
    const callback = vi.fn()
    showGoldSlipSaved({ meltedPlans: [plan('WO1', 1)], transferFailedPlans: [] }, t, callback)
    expect(warning).toHaveBeenCalledTimes(1)
    expect(warning.mock.calls[0][1]).toBe('title')
    expect(warning.mock.calls[0][2]).toBe(callback)
    expect(success).not.toHaveBeenCalled()
  })

  it('แสดงใบหลอม และรวมใบที่ย้ายไม่ได้ตามสาเหตุ', () => {
    const html = buildGoldSlipWarning(
      {
        meltedPlans: [plan('WO1', 1), plan('WO2', 2)],
        transferFailedPlans: [
          plan('WO3', 3, { message: 'สาเหตุ ก' }),
          plan('WO4', 4, { message: 'สาเหตุ ก' }),
          plan('WO5', 5, { message: null })
        ]
      },
      t
    )
    expect(html).toContain('meltedHeading(2)')
    expect(html).toContain('<div>• WO1-1, WO2-2</div><div>meltedHint</div>')
    expect(html).toContain('transferFailedHeading(3)')
    expect(html).toContain('<div>• WO3-3, WO4-4 : สาเหตุ ก</div>')
    expect(html).toContain('<div>• WO5-5</div><div>transferFailedHint</div>')
  })

  it('แสดงเฉพาะกลุ่มที่มีรายการ พร้อมบรรทัดแนะนำของกลุ่มนั้น', () => {
    const meltedOnly = buildGoldSlipWarning({ meltedPlans: [plan('WO1', 1)] }, t)
    expect(meltedOnly).toContain('meltedHint')
    expect(meltedOnly).not.toContain('transferFailed')

    const failedOnly = buildGoldSlipWarning({ transferFailedPlans: [plan('WO1', 1)] }, t)
    expect(failedOnly).toContain('transferFailedHint')
    expect(failedOnly).not.toContain('melted')
  })

  it('escape ข้อความจาก API', () => {
    const html = buildGoldSlipWarning(
      { transferFailedPlans: [plan('<b>', 1, { message: '<img src=x>' })] },
      t
    )
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;b&gt;-1 : &lt;img src=x&gt;')
  })
})
