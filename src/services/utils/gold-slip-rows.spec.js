import { describe, it, expect } from 'vitest'
import { hasSelectedPlan, planFromProductionPlanId } from './gold-slip-rows.js'

describe('hasSelectedPlan', () => {
  it('accepts an object with a positive numeric id', () => {
    expect(hasSelectedPlan({ productionPlan: { id: 5 } })).toBe(true)
  })
  it('accepts a plan without id that has wo and woNumber', () => {
    expect(hasSelectedPlan({ productionPlan: { wo: 'WO99', woNumber: '1' } })).toBe(true)
    expect(hasSelectedPlan({ productionPlan: { wo: 'WO99' } })).toBe(false)
    expect(hasSelectedPlan({ productionPlan: { woNumber: 1 } })).toBe(false)
  })
  it('rejects typed text, empty object, null and missing rows', () => {
    expect(hasSelectedPlan({ productionPlan: 'WO99' })).toBe(false)
    expect(hasSelectedPlan({ productionPlan: {} })).toBe(false)
    expect(hasSelectedPlan({ productionPlan: null })).toBe(false)
    expect(hasSelectedPlan({ productionPlan: { id: 0 } })).toBe(false)
    expect(hasSelectedPlan(null)).toBe(false)
  })
})

describe('planFromProductionPlanId', () => {
  it('splits wo and woNumber without an id', () => {
    expect(planFromProductionPlanId('WO99-001')).toEqual({ wo: 'WO99', woNumber: '001', woText: 'WO99001' })
  })
  it('splits at the last dash when wo itself has dashes', () => {
    expect(planFromProductionPlanId('WO-A-7')).toEqual({ wo: 'WO-A', woNumber: '7', woText: 'WOA7' })
  })
  it('returns null for empty or malformed values', () => {
    for (const value of [null, undefined, '', '   ', 'WO99', '-1', 'WO99-']) {
      expect(planFromProductionPlanId(value)).toBeNull()
    }
  })
})
