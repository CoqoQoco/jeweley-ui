import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

const post = vi.fn()
const get = vi.fn()
vi.mock('@/axios/axios-helper.js', () => ({
  default: { jewelry: { post: (...a) => post(...a), get: (...a) => get(...a) } }
}))

import { useAuthStore } from './authen-store.js'

const profile = (extra = {}) => (url) =>
  Promise.resolve(url === 'User/Get' ? { id: 1, ...extra } : [])

describe('authen-store mustChangePassword', () => {
  beforeEach(() => {
    localStorage.clear()
    post.mockReset()
    get.mockReset()
    setActivePinia(createPinia())
  })

  it('login stores the flag and it survives a reload', async () => {
    post.mockResolvedValue({ token: 'abc', mustChangePassword: true })
    get.mockImplementation(profile({ mustChangePassword: true }))
    await useAuthStore().login({ username: 'u', password: 'p' })
    setActivePinia(createPinia())
    expect(useAuthStore().mustChangePassword).toBe(true)
  })

  it('an API without the field is treated as not forced', async () => {
    post.mockResolvedValue({ token: 'abc' })
    get.mockImplementation(profile())
    const store = useAuthStore()
    await store.login({ username: 'u', password: 'p' })
    expect(store.mustChangePassword).toBe(false)
  })

  it('User/Get updates the flag', async () => {
    get.mockImplementation(profile({ mustChangePassword: true }))
    const store = useAuthStore()
    await store.fetchUserProfile()
    expect(store.mustChangePassword).toBe(true)
  })

  it('changeMyPassword replaces token-dk and clears the flag', async () => {
    post.mockResolvedValue({ token: 'new-token' })
    get.mockImplementation(profile({ mustChangePassword: false }))
    const store = useAuthStore()
    store.setMustChangePassword(true)
    expect(await store.changeMyPassword({ currentPassword: 'a', newPassword: 'b' })).toEqual({ changed: true })
    expect(post).toHaveBeenCalledWith(
      'User/ChangeMyPassword',
      { currentPassword: 'a', newPassword: 'b' },
      { skipErrorWhen: expect.any(Function) }
    )
    expect(localStorage.getItem('token-dk')).toBe('Bearer new-token')
    expect(store.mustChangePassword).toBe(false)
  })

  it('a rejected change keeps token and flag', async () => {
    localStorage.setItem('token-dk', 'Bearer old')
    post.mockRejectedValue(new Error('400'))
    const store = useAuthStore()
    store.setMustChangePassword(true)
    await expect(store.changeMyPassword({ currentPassword: 'x', newPassword: 'b' })).rejects.toThrow()
    expect(localStorage.getItem('token-dk')).toBe('Bearer old')
    expect(store.mustChangePassword).toBe(true)
  })

  describe('releaseForcedPasswordIfCleared', () => {
    const forced = () => {
      const store = useAuthStore()
      store.setMustChangePassword(true)
      return store
    }

    it('releases when the server says false, only once', async () => {
      get.mockImplementation(profile({ mustChangePassword: false }))
      const store = forced()
      expect(await store.releaseForcedPasswordIfCleared()).toBe(true)
      expect(store.mustChangePassword).toBe(false)
      expect(localStorage.getItem('must-change-password-dk')).toBeNull()
      expect(get).toHaveBeenCalledWith('User/Get', null, { skipError: true, skipLoading: true })

      store.setMustChangePassword(true)
      expect(await store.releaseForcedPasswordIfCleared()).toBe(false)
      expect(store.mustChangePassword).toBe(true)
    })

    it.each([
      ['server says true', () => Promise.resolve({ mustChangePassword: true })],
      ['old API without the field', () => Promise.resolve({ id: 1 })],
      ['request fails', () => Promise.reject(new Error('500'))]
    ])('stays forced when %s', async (_, impl) => {
      get.mockImplementation(impl)
      const store = forced()
      expect(await store.releaseForcedPasswordIfCleared()).toBe(false)
      expect(store.mustChangePassword).toBe(true)
    })
  })

  it('reports only the exact wrong-current-password 400', async () => {
    const reject = (message) =>
      post.mockRejectedValue(Object.assign(new Error('400'), { response: { status: 400, data: { message } } }))
    const store = useAuthStore()
    const body = { currentPassword: 'x', newPassword: 'b' }

    reject('รหัสผ่านเดิมไม่ถูกต้อง')
    expect(await store.changeMyPassword(body)).toEqual({ changed: false, wrongCurrentPassword: true })
    reject('รหัสผ่านใหม่ต้องไม่ซ้ำรหัสผ่านเดิม')
    await expect(store.changeMyPassword(body)).rejects.toThrow()
  })

  it('logout clears the flag', async () => {
    const store = useAuthStore()
    store.setMustChangePassword(true)
    await store.logout()
    expect(store.mustChangePassword).toBe(false)
    expect(localStorage.getItem('must-change-password-dk')).toBeNull()
  })
})
