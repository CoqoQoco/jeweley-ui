import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const authState = { getUser: null, permissions: [] }

vi.mock('@/stores/modules/authen/authen-store.js', () => ({
  useAuthStore: () => authState
}))
vi.mock('@/stores/modules/api/plan-update-store.js', () => ({
  usePlanUpdateApiStore: () => ({})
}))

import PlanView from './plan-view.vue'

const EDIT = 'production:edit'
const EDIT_COMPLETED = 'production:edit-completed'

const hasEditButton = (status) =>
  shallowMount(PlanView, {
    props: { modelValue: { status }, modelMatValue: [], masterCustomerType: [], masterProductType: [] },
    global: { mocks: { $t: (key) => key } }
  })
    .find('[data-testid="edit-plan-header"]')
    .exists()

describe('plan-view ปุ่มแก้ไขหัวใบ', () => {
  beforeEach(() => {
    authState.permissions = []
  })

  it.each([
    [[EDIT, EDIT_COMPLETED], 100, true],
    [[EDIT], 100, false],
    [[EDIT_COMPLETED], 100, false],
    [[EDIT], 50, true],
    [['production:view'], 50, false],
    [[EDIT, EDIT_COMPLETED], 500, false]
  ])('สิทธิ์ %j สถานะ %i → %s', (permissions, status, expected) => {
    authState.permissions = permissions
    expect(hasEditButton(status)).toBe(expected)
  })
})
