import { describe, it, expect, vi, afterEach } from 'vitest'
import { compressImage } from './image-compress.js'

class FakeImage {
  set src(value) {
    this.width = 10
    this.height = 10
    setTimeout(() => this.onload())
  }
}

describe('compressImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('toBlob คืน null = ล้มเหลว ไม่ใช่ได้ไฟล์ขยะ', async () => {
    vi.stubGlobal('Image', FakeImage)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: () => {} })
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(null))

    await expect(compressImage(new File(['x'], 'slip.jpg', { type: 'image/jpeg' }))).rejects.toThrow('toBlob')
  })

  it.each([
    ['getContext คืน null', null],
    [
      'drawImage throw',
      {
        drawImage: () => {
          throw new Error('draw failed')
        }
      }
    ]
  ])('%s = reject ไม่ค้าง', async (_, context) => {
    vi.stubGlobal('Image', FakeImage)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)

    await expect(compressImage(new File(['x'], 'slip.jpg', { type: 'image/jpeg' }))).rejects.toThrow()
  })
})
