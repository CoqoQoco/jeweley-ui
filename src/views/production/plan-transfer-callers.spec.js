import { describe, it, expect, vi, beforeEach } from 'vitest'
import { success, warning } from '@/services/alert/sweetAlerts.js'
import swAlert from '@/services/alert/sweetAlerts.js'
import TransferProduct from './plan-tracking/modal/TransferProduct.vue'
import TransferJob from './plan-tracking/modal/TransferJob.vue'
import transferJobView from './plan-view/modal/transfer-job-view.vue'
import transferProductView from './plan-view/modal/transfer-product-view.vue'
import planView from './plan-view/components/plan-view.vue'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn(), get: vi.fn() } } }))
vi.mock('@/services/alert/sweetAlerts.js', () => {
  const alerts = { success: vi.fn(), warning: vi.fn(), confirmSubmit: vi.fn() }
  return { default: alerts, ...alerts }
})

const ok = (extra) => ({
  success: true,
  successCount: 1,
  errors: [],
  receiptNumber: 'REP1',
  receipts: [],
  transferNumber: 'PLT1',
  ...extra
})
const failed = (errors = [{ message: 'สาเหตุ' }]) => ({
  success: false,
  successCount: 0,
  errors,
  receiptNumber: null,
  receipts: [],
  transferNumber: null
})
const receipts = (...numbers) => numbers.map((receiptNumber, id) => ({ id, receiptNumber }))

function context(component, extra = {}) {
  const ctx = {
    $t: (key, params) => `${key.split('.').pop()}${params ? JSON.stringify(params) : ''}`,
    $emit: vi.fn(),
    planUpdateStore: {
      submitTransfer: vi.fn(),
      fetchDataTransferExport: vi.fn().mockResolvedValue(true)
    },
    stockProductReceiptStore: { fetchDataSearchExport: vi.fn().mockResolvedValue(true) },
    ...extra
  }
  for (const [name, method] of Object.entries(component.methods)) ctx[name] = method.bind(ctx)
  return ctx
}

beforeEach(() => vi.clearAllMocks())

describe.each([
  [
    'TransferProduct',
    TransferProduct,
    { isExportReceipt: true, targetStatus: 100 },
    (ctx) => ctx.stockProductReceiptStore.fetchDataSearchExport
  ],
  [
    'TransferJob',
    TransferJob,
    { isExportTransfer: true, targetStatus: 60 },
    (ctx) => ctx.planUpdateStore.fetchDataTransferExport
  ]
])('%s', (_, component, form, exportOf) => {
  const make = (result, extra) => {
    const ctx = context(component, {
      selectedValue: [{ id: 1 }],
      allowItem: 100,
      form: { ...form },
      val: {},
      stausTransferValue: 95,
      masterStatus: [],
      ...extra
    })
    ctx.planUpdateStore.submitTransfer.mockResolvedValue(result)
    return ctx
  }

  it('สำเร็จ → ออกเอกสาร ปิด รีเฟรช ไม่เตือน', async () => {
    const ctx = make(ok())
    await ctx.submit()
    expect(exportOf(ctx)).toHaveBeenCalledTimes(1)
    expect(ctx.$emit).toHaveBeenCalledWith('closeModal', 'fetch')
    expect(ctx.selectedValue).toEqual([])
    expect(warning).not.toHaveBeenCalled()
  })

  it('ไม่ผ่านทุกใบ → หน้าต่างและใบที่เลือกยังอยู่ ไม่ออกเอกสาร', async () => {
    const ctx = make(failed())
    await ctx.submit()
    expect(exportOf(ctx)).not.toHaveBeenCalled()
    expect(ctx.$emit).not.toHaveBeenCalled()
    expect(ctx.selectedValue).toHaveLength(1)
  })

  it.each([
    ['คืน false', (fn) => fn.mockResolvedValue(false)],
    ['throw', (fn) => fn.mockRejectedValue(new Error('x'))]
  ])('export %s → ปิดและรีเฟรช แล้วเตือนว่าออกเอกสารไม่ได้', async (__, arrange) => {
    const ctx = make(ok())
    arrange(exportOf(ctx))
    await ctx.submit()
    expect(ctx.$emit).toHaveBeenCalledWith('closeModal', 'fetch')
    expect(warning).toHaveBeenCalledTimes(1)
    expect(warning.mock.calls[0][1]).toBe('exportFailedTitle')
    expect(warning.mock.calls[0][0]).toContain('PLT1')
  })

  it('export ได้ 401 → ปิดหน้าต่าง ไม่รีเฟรช ไม่เปิดกล่องทับ session หมดอายุ', async () => {
    const ctx = make(ok())
    exportOf(ctx).mockRejectedValue(Object.assign(new Error('x'), { response: { status: 401 } }))
    await ctx.submit()
    expect(ctx.$emit).toHaveBeenCalledWith('closeModal', undefined)
    expect(warning).not.toHaveBeenCalled()
  })

  it('เกิน 100 ใบ → เตือนแล้วหยุด ไม่ยืนยัน ไม่ยิง API', () => {
    const ctx = make(ok(), { selectedValue: Array(101).fill({}) })
    ctx.onSubmit()
    expect(warning).toHaveBeenCalledWith(
      'countExceededDetail{"selected":101,"max":100}',
      'countExceeded'
    )
    expect(swAlert.confirmSubmit).not.toHaveBeenCalled()
    expect(ctx.planUpdateStore.submitTransfer).not.toHaveBeenCalled()
  })

  it('100 ใบพอดี → ขึ้นกล่องยืนยัน', () => {
    const ctx = make(ok(), { selectedValue: Array(100).fill({}) })
    ctx.onSubmit()
    expect(swAlert.confirmSubmit).toHaveBeenCalledTimes(1)
  })
})

describe('TransferProduct เอกสารใบรับ', () => {
  const run = async (result) => {
    const ctx = context(TransferProduct, { selectedValue: [], form: { isExportReceipt: true } })
    ctx.planUpdateStore.submitTransfer.mockResolvedValue(result)
    await ctx.submit()
    return ctx.stockProductReceiptStore.fetchDataSearchExport
  }

  it.each([
    ['หลายใบ ใช้เลขโอน', ok({ receipts: receipts('REP1', 'REP2') }), ['REP1', 'REP2'], 'PLT1'],
    ['ใบเดียว ชื่อเดิม', ok({ receipts: receipts('REP2') }), ['REP2'], 'REP2'],
    ['API รุ่นเก่า', ok(), ['REP1'], 'REP1']
  ])('%s', async (_, result, numbers, name) => {
    const { form, title } = (await run(result)).mock.calls[0][0]
    expect(form.receiptNumbers).toEqual(numbers)
    expect(title).toBe(`transferTitle_${name}`)
  })

  it.each([
    ['หลายใบ บอกหัวกับท้าย', receipts('REP1', 'REP2', 'REP3'), 'receiptRange{"first":"REP1","last":"REP3"}'],
    ['ใบเดียว', receipts('REP2'), 'receiptNumber{"number":"REP2"}']
  ])('export ล้ม %s', async (_, list, line) => {
    const ctx = context(TransferProduct, { selectedValue: [], form: { isExportReceipt: true } })
    ctx.planUpdateStore.submitTransfer.mockResolvedValue(ok({ receipts: list }))
    ctx.stockProductReceiptStore.fetchDataSearchExport.mockResolvedValue(false)
    await ctx.submit()
    expect(warning.mock.calls[0][0]).toContain(`<div>${line}</div><div>exportFailedHint</div>`)
  })

  it('export ล้มและไม่มีเลขใบรับ → ไม่แสดงบรรทัดเลขใบรับ', async () => {
    await run(ok({ receiptNumber: null }))
    expect(warning.mock.calls[0][0]).not.toContain('receipt')
  })

  it('ไม่มีเลข → ไม่เรียก export', async () => {
    expect(await run(ok({ receiptNumber: null }))).not.toHaveBeenCalled()
  })
})

describe('plan-view ใบเดียว', () => {
  const props = { model: { id: 1 }, form: {}, statusTransfer: 95, statusTransferValue: 50 }

  it('transfer-job-view ไม่ผ่าน → ไม่ปิด ไม่ throw', async () => {
    const ctx = context(transferJobView, props)
    ctx.planUpdateStore.submitTransfer.mockResolvedValue(failed())
    await ctx.submit()
    expect(ctx.$emit).not.toHaveBeenCalled()
  })

  it('transfer-product-view ไม่ผ่าน → ไม่ขึ้นว่าสำเร็จ ไม่ throw', async () => {
    const ctx = context(transferProductView, props)
    ctx.planUpdateStore.submitTransfer.mockResolvedValue(failed())
    await ctx.submit()
    expect(success).not.toHaveBeenCalled()
    expect(ctx.$emit).not.toHaveBeenCalled()
  })

  it('transfer-product-view สำเร็จ → ขึ้นสำเร็จ', async () => {
    const ctx = context(transferProductView, props)
    ctx.planUpdateStore.submitTransfer.mockResolvedValue(ok())
    await ctx.submit()
    expect(success).toHaveBeenCalledTimes(1)
  })
})

describe('plan-view processCVDJob', () => {
  const run = async (step1, step2) => {
    const ctx = context(planView, { model: { id: 1, status: 90 } })
    const submit = ctx.planUpdateStore.submitTransfer
    submit.mockResolvedValueOnce(step1)
    if (step2 instanceof Error) submit.mockRejectedValueOnce(step2)
    else submit.mockResolvedValueOnce(step2)
    ctx.result = await ctx.processCVDJob()
    return ctx
  }
  const httpError = (status, message) =>
    Object.assign(new Error('x'), { response: { status, data: { message } } })

  it('สำเร็จทั้ง 2 ขั้น → รีเฟรช ไม่เตือน', async () => {
    const ctx = await run(ok(), ok())
    expect(ctx.result).toBe(true)
    expect(ctx.$emit).toHaveBeenCalledWith('onCVDJob')
    expect(warning).not.toHaveBeenCalled()
  })

  it('ขั้น 1 ไม่ผ่าน → ไม่เปิดกล่องทับ ไม่ทำขั้น 2', async () => {
    const ctx = await run(failed())
    expect(ctx.planUpdateStore.submitTransfer).toHaveBeenCalledTimes(1)
    expect(warning).not.toHaveBeenCalled()
    expect(ctx.$emit).not.toHaveBeenCalled()
  })

  it.each([
    [
      'errors',
      failed([{ message: '<b>ก' }]),
      '<div>cvdReason{"reason":"&lt;b&gt;ก"}</div><div>cvdStockFailedHint</div>'
    ],
    [
      'throw มีข้อความ',
      httpError(500, 'ข'),
      '<div>cvdReason{"reason":"ข"}</div><div>cvdStockFailedHint</div>'
    ],
    ['server ตอบ error ไม่มีข้อความ', httpError(500), '<div>cvdStockFailedHint</div>']
  ])('ขั้น 2 ล้ม (%s) → แจ้งว่ายังไม่เข้าคลัง แล้วรีเฟรช', async (_, step2, body) => {
    const ctx = await run(ok(), step2)
    expect(ctx.result).toBe(false)
    expect(warning).toHaveBeenCalledWith(body, 'cvdStockFailedTitle')
    expect(ctx.$emit).toHaveBeenCalledWith('onCVDJob')
    expect(ctx.planUpdateStore.submitTransfer.mock.calls[1][0].showWarning).toBe(false)
  })

  it('ขั้น 2 ไม่มีคำตอบ (timeout/เน็ตหลุด) → บอกว่ายังไม่ทราบผล รีเฟรชหลังปิดกล่อง', async () => {
    const ctx = await run(ok(), new Error('timeout'))
    expect(ctx.result).toBe(false)
    expect(warning).toHaveBeenCalledTimes(1)
    const [body, title, close] = warning.mock.calls[0]
    expect([body, title]).toEqual(['cvdUnknownNote', 'cvdUnknownTitle'])
    expect(ctx.$emit).not.toHaveBeenCalled()
    close()
    expect(ctx.$emit).toHaveBeenCalledWith('onCVDJob')
  })

  it('ขั้น 2 ได้ 401 → ไม่เปิดกล่องทับ login', async () => {
    await expect(run(ok(), httpError(401))).rejects.toThrow()
    expect(warning).not.toHaveBeenCalled()
  })
})
