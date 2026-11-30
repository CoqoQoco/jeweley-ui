import { describe, it, expect } from 'vitest'
import {
  canPreview,
  buildPreviewRequest,
  linkableItems,
  skippedItems,
  buildExpectedLinks,
  planIssueKey,
  resultKey,
  buildLinkFields,
  planLabel
} from './inbound-plan-link-helpers.js'

const plan = { productionPlanId: 1, wo: '6911008', woNumber: '9', status: 70, statusName: 'คัดพลอย' }
const full = { code: 'A', receiveQty: 60, receiveWeight: 0.161, result: 'LINK_FULL', itemNo: 'G-1', rowQty: 60, rowWeight: 0.161 }
const part = { code: 'B', receiveQty: 2, receiveWeight: 0.01, result: 'LINK_PARTIAL', itemNo: 'G-2', rowQty: 5, rowWeight: 0.05 }
const multi = { code: 'C', result: 'MULTIPLE_ROWS' }
const preview = { plan, planIssue: null, items: [full, part, multi] }

describe('canPreview', () => {
  const base = { type: 3, poOrJob: ' 6911008-9 ', gems: [{ code: 'A' }] }
  it('รับคืน + มี job + มีพลอย', () => expect(canPreview(base)).toBe(true))
  it('type อื่นไม่เรียก', () => expect(canPreview({ ...base, type: 1 })).toBe(false))
  it('job ว่างไม่เรียก', () => expect(canPreview({ ...base, poOrJob: '  ' })).toBe(false))
  it('ไม่มีพลอยไม่เรียก', () => expect(canPreview({ ...base, gems: [] })).toBe(false))
})

describe('buildPreviewRequest', () => {
  it('trim job และแปลงเลข', () => {
    expect(
      buildPreviewRequest({ type: 3, poOrJob: ' J ', gems: [{ code: 'A', receiveQty: '1.000', receiveQtyWeight: '0.500', x: 1 }] })
    ).toEqual({ type: 3, jobNoOrPO: 'J', gems: [{ code: 'A', receiveQty: 1, receiveQtyWeight: 0.5 }] })
  })
})

describe('linkable / skipped', () => {
  it('แยกแถวที่ผูกได้ออกจากแถวที่ข้าม', () => {
    expect(linkableItems(preview)).toEqual([full, part])
    expect(skippedItems(preview)).toEqual([multi])
  })
  it('planIssue หรือไม่มี plan ไม่มีแถวที่ผูกได้', () => {
    expect(linkableItems({ plan, planIssue: 'COMPLETED', items: [full] })).toEqual([])
    expect(linkableItems({ plan: null, planIssue: null, items: [full] })).toEqual([])
    expect(linkableItems(null)).toEqual([])
  })
})

describe('buildExpectedLinks', () => {
  it('ใช้ค่าแถวในใบงาน', () => {
    expect(buildExpectedLinks(preview)).toEqual([
      { itemNo: 'G-1', code: 'A', expectedQty: 60, expectedWeight: 0.161 },
      { itemNo: 'G-2', code: 'B', expectedQty: 5, expectedWeight: 0.05 }
    ])
  })
})

describe('buildLinkFields', () => {
  it('ไม่ติ๊กไม่ส่งอะไร', () => expect(buildLinkFields(false, preview)).toEqual({}))
  it('ติ๊กแต่ไม่มีแถวผูกได้ไม่ส่ง', () => expect(buildLinkFields(true, { plan, items: [multi] })).toEqual({}))
  it('ติ๊กส่ง linkPlan + expectedLinks', () => {
    const f = buildLinkFields(true, preview)
    expect(f.linkPlan).toBe(true)
    expect(f.expectedLinks).toHaveLength(2)
  })
})

describe('message mapping', () => {
  it('planIssue', () => {
    expect(planIssueKey({ planIssue: 'COMPLETED' })).toBe('planIssueCompleted')
    expect(planIssueKey({ planIssue: null })).toBeNull()
  })
  it('result', () => {
    expect(resultKey(multi)).toBe('resultMultipleRows')
    expect(resultKey(full)).toBeNull()
  })
  it('planLabel', () => expect(planLabel(plan)).toBe('6911008-9'))
})
