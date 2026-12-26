import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import api from '@/axios/axios-helper.js'
import { warning } from '@/services/alert/sweetAlerts.js'
import { ExcelHelper } from '@/services/utils/excel-js.js'
import { usePlanUpdateApiStore } from './plan-update-store.js'
import { usrStockProductReceiptApiStore } from './stock/product-receipt-api.js'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))
vi.mock('@/services/alert/sweetAlerts.js', () => ({ default: {}, warning: vi.fn() }))
vi.mock('@/services/utils/excel-js.js', () => ({
  ExcelHelper: { defaultStyles: {}, exportToExcel: vi.fn() }
}))

const items = [
  { id: 1, wo: 'WO1', woNumber: 1 },
  { id: 2, wo: 'WO2', woNumber: 2 }
]
const fail = (id, message = 'สาเหตุ') => ({ id, wo: `WO${id}`, woNumber: id, message })
const transfer = () =>
  usePlanUpdateApiStore().submitTransfer({
    formerStatus: 95,
    targetStatus: 100,
    selectedItems: items
  })

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  // ปิดกล่องทันที
  warning.mockImplementation((msg, title, callback) => callback?.())
})

describe('submitTransfer', () => {
  it('ผ่านทุกใบ → ไม่เตือน คืนผลครบ', async () => {
    const receipts = [{ id: 1, wo: 'WO1', woNumber: 1, receiptNumber: 'REP1' }]
    api.jewelry.post.mockResolvedValue({
      errors: [],
      receipts,
      receiptNumber: 'REP1',
      transferNumber: 'PLT1'
    })

    expect(await transfer()).toEqual({
      success: true,
      successCount: 2,
      errors: [],
      receiptNumber: 'REP1',
      receipts,
      transferNumber: 'PLT1'
    })
    expect(warning).not.toHaveBeenCalled()
  })

  it('response รุ่นเก่าไม่มี receipts → []', async () => {
    api.jewelry.post.mockResolvedValue({ errors: [], receiptNumber: 'REP1' })
    expect((await transfer()).receipts).toEqual([])
  })

  it('ผ่านบางใบ → รอผู้ใช้ปิดกล่องก่อนคืนผล', async () => {
    let close
    warning.mockImplementation((msg, title, callback) => (close = callback))
    api.jewelry.post.mockResolvedValue({ errors: [fail(2)], transferNumber: 'PLT1' })

    const done = vi.fn()
    const promise = transfer().then(done)
    await new Promise((resolve) => setTimeout(resolve))
    expect(done).not.toHaveBeenCalled()

    const [html, title] = warning.mock.calls[0]
    expect(title).toBe('โอนสำเร็จ 1 ใบ ไม่สำเร็จ 1 ใบ')
    expect(html).toContain('ใบที่สำเร็จโอนเรียบร้อยแล้ว ไม่ต้องโอนซ้ำ')
    expect(html).toContain('ใบงานที่โอนไม่สำเร็จ (1 ใบ)')
    expect(html).toContain('• WO2-2 : สาเหตุ')

    close()
    await promise
    expect(done).toHaveBeenCalledWith(expect.objectContaining({ success: true, successCount: 1 }))
  })

  it('ไม่ผ่านทุกใบ → success false', async () => {
    api.jewelry.post.mockResolvedValue({ errors: [fail(1), fail(2)], receipts: [] })

    expect(await transfer()).toMatchObject({ success: false, successCount: 0 })
    expect(warning.mock.calls[0][1]).toBe('โอนไม่สำเร็จ')
    expect(warning.mock.calls[0][0]).toContain('ครั้งนี้ไม่มีใบงานไหนถูกโอน')
  })

  it('escape เลขใบงานและข้อความจาก API', async () => {
    api.jewelry.post.mockResolvedValue({
      errors: [{ id: 1, wo: '<b>', woNumber: 1, message: '<img src=x>' }]
    })
    await transfer()
    expect(warning.mock.calls[0][0]).not.toContain('<img')
    expect(warning.mock.calls[0][0]).toContain('&lt;b&gt;-1 : &lt;img src=x&gt;')
  })

  it('showWarning false → ไม่เปิดกล่อง', async () => {
    api.jewelry.post.mockResolvedValue({ errors: [fail(1)] })
    await usePlanUpdateApiStore().submitTransfer({ selectedItems: [items[0]], showWarning: false })
    expect(warning).not.toHaveBeenCalled()
  })
})

describe('ใบรับ export ด้วย runnings', () => {
  const form = (receiptNumbers) => ({ receiptNumbers })
  const run = (receiptNumbers) =>
    usrStockProductReceiptApiStore().fetchDataSearchExport({
      sort: [],
      form: form(receiptNumbers),
      title: 't'
    })

  it('ส่ง runnings และกรองเหลือเฉพาะเลขที่ขอ', async () => {
    api.jewelry.post.mockResolvedValue({
      data: ['REP1', 'REP9', 'REP2'].map((receiptNumber) => ({ receiptNumber }))
    })
    ExcelHelper.exportToExcel.mockResolvedValue(true)

    expect(await run(['REP1', 'REP2'])).toBe(true)
    expect(api.jewelry.post.mock.calls[0][1].search.runnings).toEqual(['REP1', 'REP2'])
    expect(ExcelHelper.exportToExcel.mock.calls[0][0].map((x) => x['เลขที่รับสินค้า'])).toEqual([
      'REP1',
      'REP2'
    ])
  })

  it('รายการว่าง → ไม่เรียก API', async () => {
    expect(await run([])).toBe(false)
    expect(api.jewelry.post).not.toHaveBeenCalled()
  })

  it('เขียนไฟล์ไม่ได้ → คืน false', async () => {
    api.jewelry.post.mockResolvedValue({ data: [] })
    ExcelHelper.exportToExcel.mockResolvedValue(false)
    expect(await run(['REP1'])).toBe(false)
  })
})
