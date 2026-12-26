import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchSaleUserOptions } from './sale-team-options.js'

const mockFetchSaleOptions = vi.fn()
vi.mock('@/stores/modules/api/user/user-store.js', () => ({
  useUserApiStore: () => ({ fetchSaleOptions: mockFetchSaleOptions })
}))

describe('fetchSaleUserOptions', () => {
  beforeEach(() => {
    mockFetchSaleOptions.mockReset()
  })

  it('map เป็น {code, name} โดยตัดช่องว่างและรวมชื่อ-นามสกุล', async () => {
    mockFetchSaleOptions.mockResolvedValue([
      { username: 'u1', firstName: ' Somsri ', lastName: ' Jaidee ' }
    ])

    expect(await fetchSaleUserOptions()).toEqual([{ code: 'u1', name: 'Somsri Jaidee' }])
  })

  it('ชื่อว่างใช้ username', async () => {
    mockFetchSaleOptions.mockResolvedValue([{ username: 'u1', firstName: '  ', lastName: null }])

    expect(await fetchSaleUserOptions()).toEqual([{ code: 'u1', name: 'u1' }])
  })

  it('เรียงตามชื่อ', async () => {
    mockFetchSaleOptions.mockResolvedValue([
      { username: 'u1', firstName: 'Charlie' },
      { username: 'u2', firstName: 'Alice' },
      { username: 'u3', firstName: 'Bob' }
    ])

    const res = await fetchSaleUserOptions()

    expect(res.map((o) => o.name)).toEqual(['Alice', 'Bob', 'Charlie'])
  })

  it('เรียกไม่สำเร็จคืน []', async () => {
    mockFetchSaleOptions.mockRejectedValue(new Error('boom'))

    expect(await fetchSaleUserOptions()).toEqual([])
  })

  it('response ไม่ใช่ array คืน []', async () => {
    mockFetchSaleOptions.mockResolvedValue({ data: [] })

    expect(await fetchSaleUserOptions()).toEqual([])
  })
})
