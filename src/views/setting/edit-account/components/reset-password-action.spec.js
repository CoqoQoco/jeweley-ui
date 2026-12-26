import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const confirmSubmit = vi.fn()
const fetchForceResetPassword = vi.fn()
vi.mock('@/services/alert/sweetAlerts.js', () => ({ confirmSubmit: (...a) => confirmSubmit(...a) }))
vi.mock('@/stores/modules/api/user/user-store.js', () => ({
  useUserApiStore: () => ({ fetchForceResetPassword })
}))

import ResetPasswordAction from './reset-password-action.vue'

const ModalStub = {
  props: ['showModal', 'clickToClose'],
  emits: ['closeModal'],
  template: '<div v-if="showModal" class="modal-stub"><slot name="content" /><slot name="action" /></div>'
}

const mountAction = () =>
  mount(ResetPasswordAction, {
    props: { userId: 7, username: 'somsri99' },
    global: { mocks: { $t: (key) => key }, stubs: { modal: ModalStub } }
  })

describe('reset-password-action', () => {
  beforeEach(() => {
    confirmSubmit.mockReset()
    fetchForceResetPassword.mockReset()
  })

  it('confirms first, shows the temporary password, and clears it on close', async () => {
    fetchForceResetPassword.mockResolvedValue({ temporaryPassword: 'Kp7#mTw4Rx' })
    const wrapper = mountAction()
    await wrapper.find('button').trigger('click')
    expect(fetchForceResetPassword).not.toHaveBeenCalled()

    confirmSubmit.mock.calls[0][2]()
    await flushPromises()
    expect(fetchForceResetPassword).toHaveBeenCalledWith({ id: 7, username: 'somsri99' })
    expect(wrapper.find('.modal-stub').text()).toContain('Kp7#mTw4Rx')
    expect(wrapper.findComponent(ModalStub).props('clickToClose')).toBe(false)

    wrapper.findComponent(ModalStub).vm.$emit('closeModal')
    await flushPromises()
    expect(wrapper.html()).not.toContain('Kp7#mTw4Rx')
    expect(wrapper.vm.temporaryPassword).toBe('')
  })

  it('sends only one request while busy', async () => {
    fetchForceResetPassword.mockReturnValue(new Promise(() => {}))
    const wrapper = mountAction()
    await wrapper.find('button').trigger('click')
    const run = confirmSubmit.mock.calls[0][2]
    run()
    run()
    await flushPromises()
    expect(fetchForceResetPassword).toHaveBeenCalledTimes(1)
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
  })
})
