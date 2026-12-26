import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/services/alert/sweetAlerts.js', () => ({
  default: { confirmSubmit: vi.fn(), warning: vi.fn(), success: vi.fn() }
}))

import swAlert from '@/services/alert/sweetAlerts.js'
import view from './index-view.vue'

const row = (extra = {}) => ({
  stockReceiptNumber: 'R1',
  isReceipt: false,
  productNumber: 'RG-1',
  productNameEN: 'RING WG 9K',
  productNameTH: 'แหวน',
  moldDesign: 'M1',
  qty: 1,
  price: 100,
  materials: [{ type: 'Gold', typeCode: 'WG' }],
  ...extra
})

function context(rows, data = { gold: 'White Gold', goldSize: '18K' }) {
  const ctx = {
    selectedItems: rows,
    form: rows,
    data: { wo: 'WO1', woNumber: 1, receiptNumber: 'RC1', ...data },
    masterGold: [{ code: 'WG', nameEn: 'White Gold', nameTh: 'ทองขาว' }],
    topUpLots: {},
    skuGold: {},
    skuFailed: {},
    isSubmitChecking: false,
    isSilverPlan: data.gold === 'SV',
    needsMetalSelect: false,
    selectedProductionType: '',
    goldCheckModal: { show: false, rows: [], pending: null },
    receiptLotStore: {
      fetchSearch: vi.fn().mockResolvedValue([]),
      fetchSkuGold: vi.fn().mockResolvedValue([])
    },
    validateForm: () => true,
    checkPrices: vi.fn().mockResolvedValue(true),
    fetchConfirm: vi.fn(),
    $t: (key) => key,
    $i18n: { locale: 'th' }
  }
  for (const [name, method] of Object.entries(view.methods)) {
    if (!(name in ctx)) ctx[name] = method.bind(ctx)
  }
  return ctx
}

const sentPayload = async (ctx) => {
  await swAlert.confirmSubmit.mock.calls.at(-1)[2]()
  return ctx.fetchConfirm.mock.calls.at(-1)[0]
}

describe('รับสินค้าผลิต: ตรวจสีทองก่อนบันทึก', () => {
  beforeEach(() => vi.clearAllMocks())

  it('มีคำเตือน -> เปิด modal ยังไม่ตรวจราคาหรือยิงบันทึก', async () => {
    const ctx = context([row()])
    await ctx.onSubmit()
    expect(ctx.goldCheckModal.show).toBe(true)
    expect(ctx.goldCheckModal.rows).toHaveLength(1)
    expect(ctx.checkPrices).not.toHaveBeenCalled()
    expect(swAlert.confirmSubmit).not.toHaveBeenCalled()

    ctx.onGoldCheckEdit()
    expect(ctx.goldCheckModal.show).toBe(false)
    expect(ctx.fetchConfirm).not.toHaveBeenCalled()
  })

  it('รับต่อ -> ตรวจราคา ยืนยัน และ payload เหมือนแถวที่ไม่มีคำเตือน', async () => {
    const warned = context([row()])
    await warned.onSubmit()
    await warned.onGoldCheckConfirm()
    expect(warned.checkPrices).toHaveBeenCalledTimes(1)
    const warnedPayload = await sentPayload(warned)

    const clean = context([row()], { gold: 'White Gold', goldSize: '9K' })
    await clean.onSubmit()
    expect(clean.goldCheckModal.show).toBe(false)
    expect(warnedPayload).toEqual(await sentPayload(clean))
  })

  it('ใบงานเงิน -> ไม่เปิด modal', async () => {
    const ctx = context([row()], { gold: 'SV', goldSize: '18K' })
    await ctx.onSubmit()
    expect(ctx.goldCheckModal.show).toBe(false)
    expect(swAlert.confirmSubmit).toHaveBeenCalledTimes(1)
  })

  it('คลิกเดียวเรียกสองครั้ง -> ตรวจและยืนยันรอบเดียว', async () => {
    const ctx = context([row()], { gold: 'White Gold', goldSize: '9K' })
    await Promise.all([ctx.onSubmit(), ctx.onSubmit()])
    expect(ctx.checkPrices).toHaveBeenCalledTimes(1)
    expect(swAlert.confirmSubmit).toHaveBeenCalledTimes(1)
    expect(ctx.isSubmitChecking).toBe(false)
  })

  it('ตรวจล็อต/รหัสล้ม -> modal บอกว่าตรวจไม่ได้ รับต่อได้ และไม่จำผลที่ล้ม', async () => {
    const ctx = context([
      row({ productNameEN: 'RING' }),
      row({ stockReceiptNumber: 'R2', topUpStockNumber: 'L1' })
    ])
    ctx.receiptLotStore.fetchSearch.mockRejectedValue(new Error('500'))
    ctx.receiptLotStore.fetchSkuGold.mockRejectedValue(new Error('500'))
    await ctx.onSubmit()
    const [first, second] = ctx.goldCheckModal.rows
    expect(first.warnings).toEqual(['view.receiptStock.product.goldMismatch.skuUnchecked'])
    expect(second.warnings).toEqual(['view.receiptStock.product.goldMismatch.lotUnchecked'])
    expect(first.label).toBe('R1 · RG-1')
    expect(ctx.goldCheckModal.rows.every((r) => r.uncheckedOnly)).toBe(true)
    expect(ctx.receiptLotStore.fetchSearch).toHaveBeenCalledWith('L1', {
      skipError: true,
      skipLoading: false
    })
    expect(ctx.topUpLots).toEqual({})
    expect(ctx.skuGold).toEqual({})

    await ctx.onGoldCheckConfirm()
    expect((await sentPayload(ctx)).Stocks).toHaveLength(2)
  })

  it('ตรวจเฉพาะแถวที่เลือก และเช็ก SKU ใหม่ตอน submit', async () => {
    const rows = [
      row({ productNameEN: 'RING' }),
      row({ stockReceiptNumber: 'R2', productNumber: 'RG-2' })
    ]
    const ctx = context(rows)
    ctx.selectedItems = [rows[0]]
    ctx.skuGold['RG-1'] = null
    ctx.receiptLotStore.fetchSkuGold.mockResolvedValue([
      { productNumber: 'RG-1', productionType: 'Yellow Gold', productionTypeSize: '18K' }
    ])
    await ctx.onSubmit()
    expect(ctx.receiptLotStore.fetchSkuGold).toHaveBeenCalledWith(['RG-1'], { skipLoading: false })
    expect(ctx.goldCheckModal.rows.map((r) => r.key)).toEqual(['R1'])
  })

  it('ถาม SKU ด้วยรหัสดิบแบบเดียวกับ payload', async () => {
    const ctx = context([row({ productNumber: ' rg-1 ' })])
    await ctx.onSubmit()
    expect(ctx.receiptLotStore.fetchSkuGold.mock.calls[0][0]).toEqual([' rg-1 '])
  })

  it('ตรวจ SKU ไม่ได้ -> ซ่อนข้อความว่าจะบันทึกเป็นอะไร', async () => {
    const ctx = context([row()])
    ctx.receiptLotStore.fetchSkuGold.mockRejectedValue(new Error('500'))
    await ctx.onSubmit()
    const [first] = ctx.goldCheckModal.rows
    expect(first.warnings).toHaveLength(2)
    expect(first.consequences).toEqual([])
    expect(first.uncheckedOnly).toBe(false)
  })
})
