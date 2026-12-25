import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const changeMyPassword = vi.fn()
const success = vi.fn()
vi.mock('@/stores/modules/authen/authen-store.js', () => ({
  useAuthStore: () => ({ changeMyPassword })
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({ success: (...a) => success(...a) }))

import ChangePasswordForm from './change-password-form.vue'

const mountForm = () =>
  mount(ChangePasswordForm, { global: { mocks: { $t: (key) => key } } })

const fill = async (wrapper, values) => {
  const inputs = wrapper.findAll('input')
  for (const [i, value] of values.entries()) await inputs[i].setValue(value)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('change-password-form', () => {
  beforeEach(() => {
    changeMyPassword.mockReset()
    success.mockReset()
  })

  it('does not call the API when fields are invalid or mismatched', async () => {
    const wrapper = mountForm()
    await fill(wrapper, ['old', 'Kp7#mTw4Rx', 'Kp7#mTw4Ry'])
    expect(changeMyPassword).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('view.account.changePassword.confirmMismatch')
  })

  it('shows a field error for a wrong current password, matching the mode label', async () => {
    changeMyPassword.mockResolvedValue({ changed: false, wrongCurrentPassword: true })
    const wrapper = mount(ChangePasswordForm, {
      props: { temporary: true },
      global: { mocks: { $t: (key) => key } }
    })
    await fill(wrapper, ['old', 'Kp7#mTw4Rx', 'Kp7#mTw4Rx'])
    expect(wrapper.text()).toContain('view.account.changePassword.temporaryWrong')
    expect(success).not.toHaveBeenCalled()
  })

  it('submits, resets the form and emits success after the popup closes', async () => {
    changeMyPassword.mockResolvedValue({ changed: true })
    const wrapper = mountForm()
    await fill(wrapper, ['old', 'Kp7#mTw4Rx', 'Kp7#mTw4Rx'])
    expect(changeMyPassword).toHaveBeenCalledWith({ currentPassword: 'old', newPassword: 'Kp7#mTw4Rx' })
    expect(wrapper.find('input').element.value).toBe('')
    success.mock.calls[0][2]()
    expect(wrapper.emitted('success')).toHaveLength(1)
  })
})
