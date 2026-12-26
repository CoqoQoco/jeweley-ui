import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import useSlipImage from './useSlipImage.js'

vi.mock('@/services/utils/image-compress.js', () => ({ compressImage: vi.fn() }))

import { compressImage } from '@/services/utils/image-compress.js'

const host = () => mount({ mixins: [useSlipImage], template: '<div />' }).vm

function deferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useSlipImage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('เลือกไฟล์ใหม่ล้างรูปเดิมทันที และอยู่ในสถานะกำลังบีบจนเสร็จ', async () => {
    const vm = host()
    compressImage.mockResolvedValueOnce('first')
    await vm.compressSlip('a')
    expect(vm.compressedImage).toBe('first')

    const next = deferred()
    compressImage.mockReturnValueOnce(next.promise)
    const running = vm.compressSlip('b')
    expect(vm.compressedImage).toBe(null)
    expect(vm.compressingSlip).toBe(true)

    next.resolve('second')
    expect(await running).toBe('ok')
    expect(vm.compressedImage).toBe('second')
    expect(vm.compressingSlip).toBe(false)
  })

  it('บีบไม่สำเร็จ = slipFailed จนกว่าจะเลือกใหม่', async () => {
    const vm = host()
    compressImage.mockRejectedValueOnce(new Error('x'))

    expect(await vm.compressSlip('a')).toBe('failed')
    expect(vm.slipFailed).toBe(true)
    expect(vm.compressedImage).toBe(null)

    compressImage.mockResolvedValueOnce('ok-file')
    await vm.compressSlip('b')
    expect(vm.slipFailed).toBe(false)
  })

  it('ผลของรอบก่อนที่มาช้าถูกทิ้ง ทั้งสำเร็จและล้มเหลว', async () => {
    const vm = host()
    const first = deferred()
    const second = deferred()
    compressImage.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const a = vm.compressSlip('a')
    const b = vm.compressSlip('b')

    first.resolve('old')
    expect(await a).toBe('stale')
    expect(vm.compressedImage).toBe(null)
    expect(vm.compressingSlip).toBe(true)

    vm.clearSlip()
    second.reject(new Error('late'))
    expect(await b).toBe('stale')
    await flushPromises()
    expect(vm.slipFailed).toBe(false)
  })
})
