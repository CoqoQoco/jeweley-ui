import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import swAlert from '@/services/alert/sweetAlerts.js'

const post = vi.fn()

vi.mock('@/axios/axios-helper.js', () => ({
  default: { jewelry: { post: (...args) => post(...args) } }
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({
  default: { confirmSubmit: vi.fn(), warning: vi.fn(), success: vi.fn() },
  confirmSubmit: vi.fn(),
  warning: vi.fn(),
  success: vi.fn()
}))

import { useReceiptProductionApiStore } from '@/stores/modules/api/receipt/receipt-production-api.js'
import NewView from './new-gr-production/index-view.vue'
import OldView from './gr-production/index-view.vue'

const DRAFT = 'ReceiptProduction/Darft'
const CONFIRM = 'ReceiptProduction/Confirm'
const sent = (url) => post.mock.calls.filter((c) => c[0] === url).map((c) => c[1])

// จำลอง server: ออก version ใหม่ทุกครั้งที่เขียนสำเร็จ
function server(planVersion) {
  let version = 0
  post.mockImplementation((url) => {
    if (url === 'ReceiptProduction/GetPlan') {
      return Promise.resolve({ receiptNumber: 'RC1', receiptVersion: planVersion })
    }
    if (planVersion === undefined) {
      return Promise.resolve(url === DRAFT ? 'success' : { stocks: [] })
    }
    const next = `v${++version}`
    return Promise.resolve(
      url === DRAFT
        ? { status: 'success', receiptVersion: next }
        : { stocks: [], receiptVersion: next }
    )
  })
}

async function context(view) {
  const store = useReceiptProductionApiStore()
  await store.fetchDataGetPlan({ formValue: { running: 'P1' } })
  const ctx = {
    receiptProductionStore: store,
    data: { receiptNumber: 'RC1' },
    form: [{ stockReceiptNumber: 'R1' }],
    selectedItems: [{ stockReceiptNumber: 'R1' }],
    isShow: {},
    fetchData: vi.fn(),
    $t: (key) => key
  }
  ctx.fetchDraft = view.methods.fetchDraft.bind(ctx)
  ctx.fetchConfirm = view.methods.fetchConfirm.bind(ctx)
  return ctx
}

const payload = () => ({ receiptNumber: 'RC1', Stocks: [] })

describe.each([
  ['new-gr-production', NewView],
  ['gr-production', OldView]
])('receiptVersion: %s', (name, view) => {
  beforeEach(() => {
    setActivePinia(createPinia())
    post.mockReset()
  })

  it('ร่างสองครั้ง แล้วรับ แล้วรับต่อ ใช้ version ล่าสุดทุกครั้ง', async () => {
    server('0')
    const ctx = await context(view)
    await ctx.fetchDraft()
    await ctx.fetchDraft()
    await ctx.fetchConfirm(payload())
    await ctx.fetchConfirm(payload())

    expect(sent(DRAFT).map((x) => x.receiptVersion)).toEqual(['0', 'v1'])
    expect(sent(CONFIRM).map((x) => x.receiptVersion)).toEqual(['v2', 'v3'])
  })

  it('คำขอซ้อนต่อคิวกัน และรับสินค้าซ้ำระหว่างรอถูกทิ้ง', async () => {
    server('0')
    const ctx = await context(view)
    await Promise.all([
      ctx.fetchDraft(),
      ctx.fetchConfirm(payload()),
      ctx.fetchConfirm(payload())
    ])

    expect(sent(DRAFT)[0].receiptVersion).toBe('0')
    expect(sent(CONFIRM).map((x) => x.receiptVersion)).toEqual(['v1'])
  })

  it('payload ที่ค้างรอใน modal ใช้ version ตอนยิงจริง', async () => {
    server('0')
    const ctx = await context(view)
    const pending = payload()
    await ctx.fetchDraft()
    await ctx.fetchConfirm(pending)

    expect(sent(CONFIRM)[0].receiptVersion).toBe('v1')
    expect(pending).not.toHaveProperty('receiptVersion')
  })

  it('API เก่าไม่คืน version -> ไม่ส่ง และรับ response "success" ได้', async () => {
    server(undefined)
    const ctx = await context(view)
    await ctx.fetchDraft()
    await ctx.fetchConfirm(payload())

    expect(sent(DRAFT)[0]).not.toHaveProperty('receiptVersion')
    expect(sent(CONFIRM)[0]).not.toHaveProperty('receiptVersion')
  })

  it('โดนปฏิเสธ -> ไม่โหลดใหม่ ข้อมูลยังอยู่ และยิงครั้งถัดไปได้', async () => {
    server('0')
    const ctx = await context(view)
    post.mockRejectedValueOnce(new Error('400'))
    await expect(ctx.fetchConfirm(payload())).rejects.toThrow('400')

    expect(ctx.fetchData).not.toHaveBeenCalled()
    expect(ctx.form).toHaveLength(1)
    if (name === 'new-gr-production') expect(ctx.selectedItems).toHaveLength(1)

    await ctx.fetchConfirm(payload())
    expect(sent(CONFIRM).map((x) => x.receiptVersion)).toEqual(['0', '0'])
  })
})

describe('receiptVersion: โหลดใหม่และคำขอซ้อน (new-gr-production)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const row = (price) => ({ stockReceiptNumber: 'R1', isReceipt: false, price, qty: 1, materials: [] })

  function pageContext(rows) {
    const ctx = {
      data: { receiptNumber: 'RC1' },
      form: rows,
      selectedItems: [row(1)],
      loadSeq: 0,
      isSubmitChecking: false,
      goldCheckModal: { show: false, rows: [], pending: null },
      needsMetalSelect: false,
      validateForm: () => true,
      goldMismatchRows: vi.fn().mockResolvedValue([]),
      checkPrices: vi.fn().mockResolvedValue(true),
      fetchConfirm: vi.fn(),
      finishPriceCheck: vi.fn(),
      $t: (key) => key
    }
    for (const name of ['onSubmit', 'submitReceipt', 'cancelPendingSubmit']) {
      ctx[name] = NewView.methods[name].bind(ctx)
    }
    return ctx
  }

  it('ส่งค่าจาก form ปัจจุบัน ไม่ใช่ object ที่การเลือกจำไว้', async () => {
    const ctx = pageContext([row(999)])
    await ctx.onSubmit()
    await swAlert.confirmSubmit.mock.calls[0][2]()
    expect(ctx.fetchConfirm.mock.calls[0][0].Stocks[0].price).toBe(999)
  })

  it('โหลดใหม่ระหว่างรอตรวจราคา -> ไม่ถามยืนยัน', async () => {
    const ctx = pageContext([row(1)])
    ctx.checkPrices.mockImplementation(async () => {
      ctx.cancelPendingSubmit()
      return true
    })
    await ctx.onSubmit()
    expect(swAlert.confirmSubmit).not.toHaveBeenCalled()
    expect(ctx.isSubmitChecking).toBe(false)
  })

  it('โหลดใหม่หลังกล่องยืนยันเปิด -> กดยืนยันไม่ส่ง payload เก่า', async () => {
    const ctx = pageContext([row(1)])
    await ctx.onSubmit()
    ctx.cancelPendingSubmit()
    await swAlert.confirmSubmit.mock.calls[0][2]()
    expect(ctx.fetchConfirm).not.toHaveBeenCalled()
  })

  it('form ว่าง (โหลดล้ม) -> ไม่ส่งร่าง', async () => {
    const ctx = await context(NewView)
    post.mockClear()
    ctx.form = []
    await ctx.fetchDraft()
    expect(post).not.toHaveBeenCalled()
  })

  it('รับสินค้าซ้ำระหว่างรอ -> แจ้งกำลังบันทึก', async () => {
    server('0')
    const ctx = await context(NewView)
    const first = ctx.fetchConfirm(payload())
    await ctx.fetchConfirm(payload())
    await first
    expect(swAlert.warning).toHaveBeenCalledTimes(1)
    expect(sent(CONFIRM)).toHaveLength(1)
  })

  it('GetPlan รอคำขอเขียนของใบเดียวกันก่อน แต่ใบอื่นไม่ต้องรอ', async () => {
    server('0')
    const ctx = await context(NewView)
    let release
    post.mockImplementationOnce(() => new Promise((resolve) => (release = resolve)))
    const draft = ctx.fetchDraft()
    const load = ctx.receiptProductionStore.fetchDataGetPlan({ formValue: { running: 'RC1' } })
    await ctx.receiptProductionStore.fetchDataGetPlan({ formValue: { running: 'RC2' } })
    expect(sent('ReceiptProduction/GetPlan').map((x) => x.running)).toEqual(['P1', 'RC2'])

    release({ status: 'success', receiptVersion: 'v1' })
    await Promise.all([draft, load])
    expect(sent('ReceiptProduction/GetPlan').map((x) => x.running)).toEqual(['P1', 'RC2', 'RC1'])
  })
})
