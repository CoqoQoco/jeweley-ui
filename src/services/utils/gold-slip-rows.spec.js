import { describe, it, expect } from 'vitest'
import { hasSelectedPlan } from './gold-slip-rows.js'

describe('hasSelectedPlan', () => {
  it('accepts an object with a positive numeric id', () => {
    expect(hasSelectedPlan({ productionPlan: { id: 5 } })).toBe(true)
  })
  it('rejects typed text, empty object, null and missing rows', () => {
    expect(hasSelectedPlan({ productionPlan: 'WO99' })).toBe(false)
    expect(hasSelectedPlan({ productionPlan: {} })).toBe(false)
    expect(hasSelectedPlan({ productionPlan: null })).toBe(false)
    expect(hasSelectedPlan({ productionPlan: { id: 0 } })).toBe(false)
    expect(hasSelectedPlan(null)).toBe(false)
  })
})
