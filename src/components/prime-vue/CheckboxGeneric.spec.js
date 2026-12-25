import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'

import CheckboxGeneric from './CheckboxGeneric.vue'

const global = { plugins: [PrimeVue] }

const mountBox = (props) => mount(CheckboxGeneric, { props: { label: 'A', ...props }, global })

describe('CheckboxGeneric disabledReason', () => {
  it('shows the reason only while disabled and links it to the input', async () => {
    const wrapper = mountBox({ disabled: true, disabledReason: 'locked because' })
    const input = wrapper.find('input')
    const reason = wrapper.find('.checkbox-reason')
    expect(reason.text()).toBe('locked because')
    expect(input.attributes('aria-describedby')).toBe(reason.attributes('id'))
    expect(wrapper.find('.checkbox-label').classes()).toContain('is-disabled')
    expect(wrapper.classes()).toEqual(['checkbox-wrapper', 'has-reason'])

    await wrapper.setProps({ disabled: false })
    expect(wrapper.find('.checkbox-reason').exists()).toBe(false)
    expect(wrapper.find('input').attributes('aria-describedby')).toBeUndefined()
  })

  it('renders no extra node or aria without the prop', () => {
    const wrapper = mountBox({ disabled: true })
    expect(wrapper.find('.checkbox-reason').exists()).toBe(false)
    expect(wrapper.find('input').attributes('aria-describedby')).toBeUndefined()
    expect(wrapper.classes()).toEqual(['checkbox-wrapper'])
  })
})
