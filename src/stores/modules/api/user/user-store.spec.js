import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import api from '@/axios/axios-helper.js'
import { useUserApiStore } from './user-store.js'

vi.mock('@/axios/axios-helper.js', () => ({
  default: { jewelry: { get: vi.fn(), post: vi.fn() } }
}))

vi.mock('@/stores/modules/authen/authen-store.js', () => ({
  useAuthStore: vi.fn()
}))

describe('useUserApiStore — fetchSaleOptions', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('เรียก GET User/SaleOptions พร้อม skipError', async () => {
    api.jewelry.get.mockResolvedValue([])

    await useUserApiStore().fetchSaleOptions()

    expect(api.jewelry.get).toHaveBeenCalledWith('User/SaleOptions', null, { skipError: true })
  })
})
