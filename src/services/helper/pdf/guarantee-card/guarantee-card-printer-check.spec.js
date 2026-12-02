import { describe, it, expect, vi, beforeEach } from 'vitest'

const mocks = vi.hoisted(() => ({
  checkBridgeHealth: vi.fn(),
  getBridgeConfig: vi.fn(),
  getPrinterState: vi.fn()
}))
vi.mock('@/services/api/print-bridge-service.js', () => mocks)

import { checkCardPrinterReady, isBridgeVersionSupported } from './guarantee-card-printer-check.js'

describe('isBridgeVersionSupported', () => {
  it('เทียบตัวเลข major.minor', () => {
    expect(isBridgeVersionSupported('2.3')).toBe(false)
    expect(isBridgeVersionSupported('2.4')).toBe(true)
    expect(isBridgeVersionSupported('2.10')).toBe(true)
    expect(isBridgeVersionSupported('3.0')).toBe(true)
    expect(isBridgeVersionSupported('')).toBe(false)
  })
})

describe('checkCardPrinterReady', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => m.mockReset())
    mocks.checkBridgeHealth.mockResolvedValue(true)
    mocks.getBridgeConfig.mockResolvedValue({ version: '2.4' })
    mocks.getPrinterState.mockResolvedValue({ offline: false })
  })

  it('config null → updateBridge', async () => {
    mocks.getBridgeConfig.mockResolvedValue(null)
    expect(await checkCardPrinterReady('ZC300')).toEqual({ ok: false, reason: 'updateBridge' })
  })

  it('version 2.3 → updateBridge', async () => {
    mocks.getBridgeConfig.mockResolvedValue({ version: '2.3' })
    expect((await checkCardPrinterReady('ZC300')).reason).toBe('updateBridge')
  })

  it('offline → offline', async () => {
    mocks.getPrinterState.mockResolvedValue({ offline: true })
    expect((await checkCardPrinterReady('ZC300')).reason).toBe('offline')
  })

  it('found:false → notFound', async () => {
    mocks.getPrinterState.mockResolvedValue({ found: false })
    expect((await checkCardPrinterReady('ZC300')).reason).toBe('notFound')
  })

  it('ปกติ → ok', async () => {
    expect(await checkCardPrinterReady('ZC300')).toEqual({ ok: true })
  })
})
