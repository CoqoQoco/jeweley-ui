import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import InputTextGeneric from './InputTextGeneric.vue'

const mountInput = (props = {}, attrs = {}) =>
  mount(InputTextGeneric, { props, attrs, global: { mocks: { $t: (key) => key } } })

describe('InputTextGeneric', () => {
  it('keeps a bare input for non-password types', () => {
    const wrapper = mountInput({ type: 'text' })
    expect(wrapper.element.tagName).toBe('INPUT')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('password has a toggle button that reveals and hides, keeping autocomplete', async () => {
    const wrapper = mountInput({ type: 'password', modelValue: 'secret' }, { autocomplete: 'new-password' })
    const input = wrapper.find('input')
    const button = wrapper.find('button')
    expect(input.attributes('type')).toBe('password')
    expect(input.attributes('autocomplete')).toBe('new-password')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('aria-label')).toBe('common.btn.showPassword')

    await button.trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(button.attributes('aria-label')).toBe('common.btn.hidePassword')

    await button.trigger('click')
    expect(input.attributes('type')).toBe('password')
  })

  it('password emits the typed value', async () => {
    const wrapper = mountInput({ type: 'password' })
    await wrapper.find('input').setValue(' a b ')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([' a b '])
  })
})
