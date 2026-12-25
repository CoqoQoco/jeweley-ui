import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest'
import axios from 'axios'

const swAlertError = vi.fn()
const logout = vi.fn()
const routerPush = vi.fn()
const setMustChangePassword = vi.fn()

vi.mock('@/services/alert/sweetAlerts.js', () => ({ default: { error: (...a) => swAlertError(...a) } }))
vi.mock('@/stores/modules/master/loading-store.js', () => ({
  useLoadingStore: () => ({ showLoading: vi.fn(), hideLoading: vi.fn() })
}))
vi.mock('@/stores/modules/authen/authen-store.js', () => ({
  useAuthStore: () => ({ logout, setMustChangePassword })
}))
vi.mock('@/router', () => ({ default: { currentRoute: { value: { fullPath: '/x' } }, push: (...a) => routerPush(...a) } }))
vi.mock('@/router/device-redirect.js', () => ({ buildLoginLocation: () => '/login' }))

const originalAdapter = axios.defaults.adapter
let adapterImpl
let seenConfigs = []

const loadHelper = async () => {
  axios.defaults.adapter = async (config) => {
    seenConfigs.push(config)
    return adapterImpl(config)
  }
  vi.resetModules()
  return (await import('./axios-helper.js')).default
}

const reply = (config, status, data = {}, headers = {}) => {
  const response = { data, status, statusText: String(status), headers, config }
  if (status >= 200 && status < 300) return response
  const err = new axios.AxiosError(`HTTP ${status}`, 'ERR_BAD_REQUEST', config, null, response)
  return Promise.reject(err)
}

describe('axios-helper', () => {
  afterAll(() => {
    axios.defaults.adapter = originalAdapter
  })

  beforeEach(() => {
    swAlertError.mockClear()
    logout.mockClear()
    routerPush.mockClear()
    setMustChangePassword.mockClear()
    seenConfigs = []
    localStorage.setItem('token-dk', 'Bearer abc')
  })

  it('sends baseURL, manual Authorization header and a cancel token', async () => {
    adapterImpl = (config) => reply(config, 200, { ok: 1 })
    const api = await loadHelper()
    const data = await api.jewelry.get('Stock/List', { page: 1 })
    expect(data).toEqual({ ok: 1 })
    const cfg = seenConfigs[0]
    expect(cfg.baseURL).toBeTruthy()
    expect(cfg.headers.get('Authorization')).toBe('Bearer abc')
    expect(cfg.params).toEqual({ page: 1 })
    expect(cfg.cancelToken).toBeTruthy()
  })

  it('posts body and lets caller headers override Authorization', async () => {
    adapterImpl = (config) => reply(config, 200, { ok: 2 })
    const api = await loadHelper()
    await api.jewelry.post('Auth/Refresh', { a: 1 }, { headers: { Authorization: 'Bearer other' } })
    const cfg = seenConfigs[0]
    expect(cfg.method).toBe('post')
    expect(JSON.parse(cfg.data)).toEqual({ a: 1 })
    expect(cfg.headers.get('Authorization')).toBe('Bearer other')
  })

  it('on 401 shows the alert and logs out via the alert callback (no silent retry)', async () => {
    adapterImpl = (config) => reply(config, 401, { message: 'unauthorized' }, { 'token-expired': 'true' })
    const api = await loadHelper()
    await expect(api.jewelry.get('Stock/List')).rejects.toMatchObject({ handledByAxios: true })
    expect(seenConfigs).toHaveLength(1)
    expect(swAlertError).toHaveBeenCalledTimes(1)
    const callback = swAlertError.mock.calls[0][2]
    await callback()
    expect(logout).toHaveBeenCalled()
    expect(routerPush).toHaveBeenCalledWith('/login')
  })

  it('on 403 shows the API message without logout or redirect', async () => {
    adapterImpl = (config) => reply(config, 403, { message: 'ไม่สามารถเปลี่ยนสิทธิ์ของตัวเองได้' })
    const api = await loadHelper()
    await expect(api.jewelry.post('User/Update', {})).rejects.toMatchObject({ handledByAxios: true })
    expect(swAlertError).toHaveBeenCalledTimes(1)
    expect(swAlertError.mock.calls[0][0]).toBe('ไม่สามารถเปลี่ยนสิทธิ์ของตัวเองได้')
    await swAlertError.mock.calls[0][2]()
    expect(logout).not.toHaveBeenCalled()
    expect(routerPush).not.toHaveBeenCalled()
  })

  it('on 403 without message falls back to the default Thai message', async () => {
    adapterImpl = (config) => reply(config, 403, {})
    const api = await loadHelper()
    await expect(api.jewelry.get('x')).rejects.toBeTruthy()
    expect(swAlertError.mock.calls[0][0]).toBe('คุณไม่มีสิทธิ์ทำรายการนี้')
    expect(logout).not.toHaveBeenCalled()
  })

  it('skipError suppresses the alert on 403', async () => {
    adapterImpl = (config) => reply(config, 403, { message: 'no rights' })
    const api = await loadHelper()
    await expect(api.jewelry.get('x', {}, { skipError: true })).rejects.toBeTruthy()
    expect(swAlertError).not.toHaveBeenCalled()
    expect(logout).not.toHaveBeenCalled()
  })

  it('skipError suppresses the alert on 400 but not on 401', async () => {
    adapterImpl = (config) => reply(config, 400, { message: 'bad' })
    const api = await loadHelper()
    await expect(api.jewelry.get('x', {}, { skipError: true })).rejects.toBeTruthy()
    expect(swAlertError).not.toHaveBeenCalled()

    adapterImpl = (config) => reply(config, 401, { message: 'no' })
    await expect(api.jewelry.get('x', {}, { skipError: true })).rejects.toBeTruthy()
    expect(swAlertError).toHaveBeenCalledTimes(1)
  })

  it('on 403 MUST_CHANGE_PASSWORD sets the flag and redirects without any alert', async () => {
    adapterImpl = (config) => reply(config, 403, { message: 'change', code: 'MUST_CHANGE_PASSWORD' })
    const api = await loadHelper()
    await Promise.allSettled([api.jewelry.get('a'), api.jewelry.get('b', {}, { skipError: true })])
    expect(setMustChangePassword).toHaveBeenCalledWith(true)
    expect(routerPush).toHaveBeenCalledWith({ path: '/change-password', query: { redirect: '/x' } })
    expect(swAlertError).not.toHaveBeenCalled()
    expect(logout).not.toHaveBeenCalled()
  })

  it('skipErrorWhen suppresses only the matching 400', async () => {
    adapterImpl = (config) => reply(config, 400, { message: 'mine' })
    const api = await loadHelper()
    const options = { skipErrorWhen: (response) => response.data.message === 'mine' }
    await expect(api.jewelry.post('x', {}, options)).rejects.toBeTruthy()
    expect(swAlertError).not.toHaveBeenCalled()

    adapterImpl = (config) => reply(config, 400, { message: 'other' })
    await expect(api.jewelry.post('x', {}, options)).rejects.toBeTruthy()
    expect(swAlertError).toHaveBeenCalledTimes(1)

    adapterImpl = (config) => reply(config, 429, { message: 'slow down' })
    await expect(api.jewelry.post('x', {}, options)).rejects.toBeTruthy()
    expect(swAlertError).toHaveBeenCalledTimes(2)
  })
})
