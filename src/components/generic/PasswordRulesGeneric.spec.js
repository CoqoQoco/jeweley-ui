import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PasswordRulesGeneric from './PasswordRulesGeneric.vue'

const mountRules = (props) =>
  mount(PasswordRulesGeneric, { props, global: { mocks: { $t: (key) => key } } })

const rules = (wrapper) => wrapper.findAll('li').map((li) => li.attributes('data-rule'))

describe('PasswordRulesGeneric', () => {
  it('shows the 8 base rules without a confirm item', () => {
    expect(rules(mountRules({ password: 'a' }))).toEqual([
      'length', 'upper', 'lower', 'digit', 'special', 'unique', 'repeat', 'sequence'
    ])
  })

  it('adds the match item only when confirmPassword is passed', async () => {
    const wrapper = mountRules({ password: 'Kp7#mTw4Rx', confirmPassword: 'x' })
    expect(wrapper.find('[data-rule="match"]').classes()).toContain('invalid')
    await wrapper.setProps({ confirmPassword: 'Kp7#mTw4Rx' })
    expect(wrapper.find('[data-rule="match"]').classes()).toContain('valid')
  })

  it('stays neutral while a field is empty', async () => {
    const wrapper = mountRules({ password: '', confirmPassword: '' })
    expect(wrapper.findAll('li').every((li) => li.classes().includes('neutral'))).toBe(true)
    await wrapper.setProps({ password: 'a' })
    expect(wrapper.find('[data-rule="upper"]').classes()).toContain('invalid')
    expect(wrapper.find('[data-rule="match"]').classes()).toContain('neutral')
  })

  it('showRules=false renders only the match item', () => {
    expect(rules(mountRules({ password: 'a', confirmPassword: 'a', showRules: false }))).toEqual(['match'])
  })

  it('shows the disallowed character rule only when violated', () => {
    expect(rules(mountRules({ password: 'Kp7#mTw4 Rx' }))).toContain('allowedChars')
  })
})
