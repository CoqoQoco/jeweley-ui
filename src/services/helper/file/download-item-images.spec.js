import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const getBlob = vi.fn()
vi.mock('@/config/azure-storage-config.js', () => ({
  getAzureBlobAsBase64: (...a) => getBlob(...a)
}))

import {
  buildSeqNames,
  buildUniqueNames,
  buildZipFileName,
  decodeBase64Image,
  detectImageExtension,
  downloadItemImagesZip,
  resolveItemCode,
  summarizeFailedCodes,
  sanitizeFileName
} from './download-item-images.js'

const JPG = btoa(String.fromCharCode(0xff, 0xd8, 0xff, 0xe0, 1, 2))
const PNG = btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 1, 2))

describe('download-item-images pure helpers', () => {
  it('fallback ชื่อ: origin -> stockNumber -> mold -> productNumber', () => {
    expect(resolveItemCode({ stockNumberOrigin: 'A', stockNumber: 'B', mold: 'C' })).toBe('A')
    expect(resolveItemCode({ stockNumber: 'B', mold: 'C' })).toBe('B')
    expect(resolveItemCode({ mold: 'C', productNumber: 'D' })).toBe('C')
    expect(resolveItemCode({ productNumber: 'D' })).toBe('D')
  })

  it('sanitize อักขระต้องห้ามและช่องว่างหัวท้าย', () => {
    expect(sanitizeFileName('  a/b\\c:d*e?f"g<h>i|j ')).toBe('a-b-c-d-e-f-g-h-i-j')
  })

  it('ชื่อซ้ำต่อ -2 -3 ตามชื่อหลัง sanitize', () => {
    expect(buildUniqueNames(['A/1', 'A-1', 'A:1', 'B'])).toEqual(['A-1', 'A-1-2', 'A-1-3', 'B'])
  })

  it('magic bytes', () => {
    expect(detectImageExtension(decodeBase64Image(JPG))).toBe('jpg')
    expect(detectImageExtension(decodeBase64Image(`data:image/png;base64,${PNG}`))).toBe('png')
    expect(detectImageExtension(new Uint8Array([1, 2, 3, 4]))).toBe('jpg')
    expect(detectImageExtension(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBe('gif')
    expect(
      detectImageExtension(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
      )
    ).toBe('webp')
    expect(
      detectImageExtension(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45])
      )
    ).toBe('jpg')
  })

  it('ชื่อ zip', () => {
    expect(buildZipFileName('INV-1')).toBe('INV-1-รูป.zip')
    expect(buildZipFileName('', new Date(2026, 11, 5))).toBe('รูปสินค้า-05-12-2026.zip')
  })
})

describe('summarizeFailedCodes', () => {
  it('เกิน 10 แสดง 10 แรก + จำนวนที่เหลือ', () => {
    const codes = Array.from({ length: 13 }, (_, i) => `C${i + 1}`)
    const r = summarizeFailedCodes(codes)
    expect(r.text).toBe('C1, C2, C3, C4, C5, C6, C7, C8, C9, C10')
    expect(r.rest).toBe(3)
    expect(summarizeFailedCodes(['A', 'B'])).toEqual({ text: 'A, B', rest: 0 })
  })
})

describe('downloadItemImagesZip', () => {
  let click
  beforeEach(() => {
    getBlob.mockReset()
    click = vi.fn()
    window.URL.createObjectURL = vi.fn(() => 'blob:x')
    window.URL.revokeObjectURL = vi.fn()
    vi.spyOn(document, 'createElement').mockImplementation(() => ({
      click,
      set href(v) {},
      set download(v) {
        this._d = v
      }
    }))
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {})
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('ใช้ imageBase64 ก่อน blob และไม่ mutate input', async () => {
    const items = [{ stockNumber: 'S1', imageBase64: JPG, imagePath: 'x.jpg' }]
    const snapshot = JSON.parse(JSON.stringify(items))
    const res = await downloadItemImagesZip({ docNo: 'D1', items })
    expect(getBlob).not.toHaveBeenCalled()
    expect(res).toMatchObject({ ok: 1, failed: 0, fileName: 'D1-รูป.zip' })
    expect(items).toEqual(snapshot)
    expect(click).toHaveBeenCalledTimes(1)
  })

  it("ดึงจาก blob; ไม่มีรูป/'' นับ failed", async () => {
    getBlob.mockImplementation(async (name) => (name === 'a.jpg' ? PNG : ''))
    const res = await downloadItemImagesZip({
      items: [
        { stockNumber: 'A', imagePath: 'a.jpg' },
        { stockNumber: 'B', imagePath: 'b.jpg' },
        { stockNumber: 'C' }
      ]
    })
    expect(res.ok).toBe(1)
    expect(res.failed).toBe(2)
    expect(res.failedCodes).toEqual(['B', 'C'])
  })

  it('ok=0 ไม่ดาวน์โหลด', async () => {
    getBlob.mockResolvedValue('')
    const res = await downloadItemImagesZip({
      docNo: 'D',
      items: [{ stockNumber: 'A', imagePath: 'a.jpg' }]
    })
    expect(res.ok).toBe(0)
    expect(click).not.toHaveBeenCalled()
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })
})

describe('nameBy seq', () => {
  it('buildSeqNames: pad ตามหลักของเลขมากสุด และใช้ itemNo ถ้ามี', () => {
    expect(buildSeqNames(Array.from({ length: 9 }, () => ({})))).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9'])
    const names = buildSeqNames(Array.from({ length: 120 }, () => ({})))
    expect(names[0]).toBe('001')
    expect(names[119]).toBe('120')
    expect(buildSeqNames([{ itemNo: 5 }, { itemNo: 12 }], { seqFromItemNo: true })).toEqual(['05', '12'])
    expect(buildSeqNames([{ itemNo: 5 }, { itemNo: 12 }])).toEqual(['1', '2'])
  })

  it('downloadItemImagesZip nameBy seq: failedCodes = "seq (code)"', async () => {
    getBlob.mockImplementation(async (name) => (name.startsWith('ok') ? JPG : ''))
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const items = [
      { stockNumber: 'DK1', imagePath: 'ok1.jpg' },
      { stockNumber: 'DK2', imagePath: 'bad.jpg' },
      { imagePath: 'bad2.jpg' }
    ]
    const result = await downloadItemImagesZip({ docNo: 'D', items, nameBy: 'seq' })
    expect(result.ok).toBe(1)
    expect(result.failedCodes).toEqual(['2 (DK2)', '3'])
  })

  it('default nameBy code: failedCodes เป็นรหัสเดิม', async () => {
    getBlob.mockResolvedValue('')
    const result = await downloadItemImagesZip({ docNo: 'D', items: [{ stockNumber: 'DK1', imagePath: 'a.jpg' }] })
    expect(result.failedCodes).toEqual(['DK1'])
  })
})
