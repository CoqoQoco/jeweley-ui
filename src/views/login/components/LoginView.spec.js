import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/stores/modules/authen/authen-store.js', () => ({ useAuthStore: () => ({}) }))
vi.mock('@/services/alert/sweetAlerts.js', () => ({ success: vi.fn() }))

import LoginView from './LoginView.vue'

const mountLogin = () => mount(LoginView, { global: { mocks: { $t: (key) => key } } })

const paste = (input, text) => {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  event.clipboardData = { getData: () => text }
  input.element.dispatchEvent(event)
  return event
}

describe('LoginView paste', () => {
  const passwordInput = (wrapper) => wrapper.find('input[type="password"]')

  it('trims surrounding spaces and newlines of pasted passwords', () => {
    const wrapper = mountLogin()
    const event = paste(passwordInput(wrapper), ' Kp7#mTw4Rx \n')
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.vm.formLogin.password).toBe('Kp7#mTw4Rx')
  })

  it('leaves a clean paste to the browser', () => {
    const event = paste(passwordInput(mountLogin()), 'Kp7#mTw4Rx')
    expect(event.defaultPrevented).toBe(false)
  })

  it('still blocks paste on the username field', () => {
    const event = paste(mountLogin().find('input[type="text"]'), 'somsri99')
    expect(event.defaultPrevented).toBe(true)
  })
})
