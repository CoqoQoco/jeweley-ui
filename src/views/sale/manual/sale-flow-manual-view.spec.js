import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import SaleFlowManualView from './sale-flow-manual-view.vue'
import StepManualGeneric from '@/components/generic/StepManualGeneric.vue'
import th from '@/language/view/sale/th.js'
import en from '@/language/view/sale/en.js'

const lookup = (lang, key) =>
  key
    .replace('view.sale.', '')
    .split('.')
    .reduce((node, part) => node?.[part], lang)

describe.each([
  ['th', th],
  ['en', en]
])('sale flow manual content (%s)', (_, lang) => {
  const sections = shallowMount(SaleFlowManualView, {
    props: { isShow: true },
    global: { mocks: { $t: (key) => lookup(lang, key) } }
  })
    .findComponent(StepManualGeneric)
    .props('sections')
  const steps = sections.flatMap((section) => section.steps)

  it('has 15 steps split 6 / 6 / 3', () => {
    expect(sections.map((s) => s.steps.length)).toEqual([6, 6, 3])
  })

  it('gives every step a title, description and its numbered images', () => {
    steps.forEach((step, index) => {
      expect(step.title).toBeTruthy()
      expect(step.desc).toBeTruthy()
      const prefix = `/sale-flow/${String(index + 1).padStart(2, '0')}`
      expect(step.images.length).toBe(index === 10 || index === 11 ? 2 : 1)
      step.images.forEach((image) => expect(image).toContain(prefix))
    })
  })

  it('names buttons instead of referring to pins', () => {
    const text = steps.map((step) => `${step.desc} ${step.warning}`).join(' ')
    expect(text).not.toMatch(/หมุด|\bpin\b/i)
  })

  it('shows warnings only on the risky steps', () => {
    const warned = steps.flatMap((step, index) => (step.warning ? [index + 1] : []))
    expect(warned).toEqual([2, 3, 9, 10, 12, 14])
  })
})
