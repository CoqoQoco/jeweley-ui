import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const fetchGetAccount = vi.fn()
vi.mock('@/stores/modules/api/user/user-store.js', () => ({
  useUserApiStore: () => ({ fetchGetAccount })
}))
vi.mock('@/stores/modules/authen/authen-store.js', () => ({
  useAuthStore: () => ({ user: { id: 3 } })
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({ confirmSubmit: vi.fn(), success: vi.fn() }))

import AccountView from './account-view.vue'

const dev = { id: 1, name: 'Dev', description: 'd' }
const sale = { id: 2, name: 'Sale', description: 's' }

const mountView = async (account) => {
  fetchGetAccount.mockResolvedValue({ id: 7, username: 'u', isActive: true, roles: [dev], ...account })
  const wrapper = mount(AccountView, {
    global: {
      mocks: { $t: (key) => key, $route: { params: { id: 7 } } },
      stubs: { BaseDataTable: true, DropdownGeneric: true, ResetPasswordAction: true }
    }
  })
  await flushPromises()
  return wrapper
}

const submit = (wrapper) => wrapper.find('button[type="submit"]')

describe('account-view locked account', () => {
  it('disables actions and shows the reason when canManageAccount is false', async () => {
    const wrapper = await mountView({ canManageAccount: false, masterRoles: [dev, sale] })
    expect(submit(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.find('.btn-red').attributes('disabled')).toBeDefined()
    expect(wrapper.find('#account-locked-reason').text()).toBe('setting.account.lockedReason')
  })

  it('explains that the own account cannot be changed', async () => {
    const wrapper = await mountView({ id: 3, canManageAccount: false, masterRoles: [dev] })
    expect(wrapper.find('#account-locked-reason').text()).toBe('setting.account.selfLockedReason')
    expect(submit(wrapper).attributes('disabled')).toBeDefined()
  })

  it('old API without the new fields behaves as before', async () => {
    const wrapper = await mountView({ masterRoles: [dev, sale] })
    expect(submit(wrapper).attributes('disabled')).toBeUndefined()
    expect(wrapper.text()).not.toContain('setting.account.lockedReason')
    expect(wrapper.vm.roleOptions({ id: null }).map((r) => r.id)).toEqual([1, 2])
  })

  it('offers only assignable roles but keeps the current one', async () => {
    const wrapper = await mountView({
      masterRoles: [{ ...dev, canAssign: false }, { ...sale, canAssign: true }]
    })
    expect(wrapper.vm.roleOptions({ id: null }).map((r) => r.id)).toEqual([2])
    expect(wrapper.vm.roleOptions({ id: 1 }).map((r) => r.id)).toEqual([1, 2])
    expect(wrapper.vm.roleOptions({ id: 9, name: 'Old' }).at(-1)).toEqual({ id: 9, name: 'Old' })
  })
})
