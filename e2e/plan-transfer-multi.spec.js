import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// โอนสินค้าเข้าคลังหลายใบงาน (/plan-order-tracking): พังแล้วสต็อกเพี้ยน (โอนซ้ำ / ไม่รู้ว่าใบไหนเข้าคลังแล้ว)

const STATUS = [
  { id: 95, nameTh: 'ประเมินราคา' },
  { id: 100, nameTh: 'สำเร็จ' }
]

const plans = (count) =>
  Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    wo: `WO900${i + 1}`,
    woNumber: 1,
    mold: `MD-${101 + i}`,
    status: 95,
    statusName: 'ประเมินราคา',
    productNumber: `DK900${i + 1}`,
    productTypeName: 'แหวน',
    productQty: 2,
    requestDate: '2026-12-20T00:00:00',
    createDate: '2026-12-01T00:00:00',
    lastUpdateStatus: '2026-12-25T00:00:00'
  }))

const receipt = (id) => ({ id, wo: `WO900${id}`, woNumber: 1, receiptNumber: `REP26122600${id}` })
const error = (id, message) => ({ id, wo: `WO900${id}`, woNumber: 1, message })
const transferred = (ids, errors = []) => ({
  message: 'success',
  receiptNumber: ids.length ? receipt(ids[0]).receiptNumber : null,
  transferNumber: ids.length ? 'PLT261226012' : null,
  receipts: ids.map(receipt),
  errors
})

// คืนใบรับเกินมา 1 ใบ เพื่อพิสูจน์ว่าหน้าจอกรองเหลือเฉพาะเลขที่ขอ
const RECEIPT_LIST = {
  data: [1, 2, 9].map((id) => ({ ...receipt(id), receiptDate: '2026-12-26T00:00:00' })),
  total: 3
}

async function openTransferModal(page, { count = 2, transfer, receiptList = RECEIPT_LIST }) {
  await seedAuth(page, { permissions: ['dashboard', 'production:view', 'production:edit'] })
  const list = plans(count)
  // รูปแม่พิมพ์ในตารางรายการ
  const images = Object.fromEntries(list.map((p) => [`jewelry-images/Mold/${p.mold}-Mold.png`, {}]))
  const api = await installApiMocks(page, {
    ...images,
    'ProductionPlan/GetProductionPlanStatus': STATUS,
    'Worker/GetWorkerProductionType': [],
    'Master/MasterGold': [],
    'Master/MasterGoldSize': [],
    'Master/MasterGem': [],
    'Master/MasterGemShape': [],
    'Master/MasterCustomerType': [],
    'Master/MasterProductType': [],
    'Master/MasterDiamondGrade': [],
    'ProductionPlan/ProductionPlanSearch': { data: list, total: list.length },
    'Production/Plan/Transfer': transfer,
    'StockProduct/PlanReceiptList': receiptList
  })
  const downloads = []
  page.on('download', (download) => downloads.push(download.suggestedFilename()))

  await page.goto('/plan-order-tracking')
  await page.locator('.p-multiselect').first().click()
  await page.locator('.p-multiselect-item', { hasText: 'ประเมินราคา' }).click()
  await page.keyboard.press('Escape')
  await page.locator('button[type="submit"]:has(i.bi-search)').click()
  await page.locator('button[title="โอนสินค้า"]').click()

  const modal = page.locator('.modal-container:visible')
  await expect(modal.locator('tbody tr')).toHaveCount(count)
  await modal.locator('thead input[type="checkbox"], thead .p-checkbox-box').first().click()
  await expect(modal).toContainText(`จำนวนที่เลือก ${count} รายการ`)

  return { api, downloads, modal, submit: modal.locator('form button[type="submit"]') }
}

async function confirmTransfer(page, submit) {
  await submit.click()
  await page.locator('.swal2-confirm').click()
}

const searches = (api) => api.callsTo('ProductionPlan/ProductionPlanSearch').length

async function expectClosedAndRefetched(page, api, before) {
  await expect(page.locator('.modal-container form')).toBeHidden()
  await expect.poll(() => searches(api)).toBe(before + 1)
}

test('สำเร็จ 2 ใบ → ขอใบรับครบทุกเลข ไฟล์เดียว ปิดหน้าต่าง รีเฟรช', async ({ page }) => {
  const { api, downloads, submit } = await openTransferModal(page, { transfer: transferred([1, 2]) })
  const before = searches(api)
  await confirmTransfer(page, submit)

  await expectClosedAndRefetched(page, api, before)
  await expect.poll(() => downloads).toEqual(['เอกสารโอนสินค้า_PLT261226012.xlsx'])
  expect(api.callsTo('StockProduct/PlanReceiptList')[0].body.search.runnings).toEqual([
    'REP261226001',
    'REP261226002'
  ])
  await expect(page.locator('.swal2-popup')).toHaveCount(0)
  api.assertNoLeak()
})

test('ผ่านบางใบ → เตือนใบที่ไม่ผ่าน กดตกลงแล้วออกเอกสารใบที่สำเร็จ ปิด รีเฟรช', async ({ page }) => {
  const { api, downloads, submit } = await openTransferModal(page, {
    transfer: transferred([1], [error(2, 'แผนการผลิตนี้ได้ทำการหลอมเเล้ว')])
  })
  const before = searches(api)
  await confirmTransfer(page, submit)

  await expect(page.locator('.swal2-title')).toHaveText('โอนสำเร็จ 1 ใบ ไม่สำเร็จ 1 ใบ')
  const body = page.locator('.swal2-html-container')
  await expect(body).toContainText('ใบที่สำเร็จโอนเรียบร้อยแล้ว ไม่ต้องโอนซ้ำ')
  await expect(body).toContainText('• WO9002-1 : แผนการผลิตนี้ได้ทำการหลอมเเล้ว')
  expect(api.callsTo('StockProduct/PlanReceiptList')).toHaveLength(0)

  await page.locator('.swal2-confirm').click()
  await expectClosedAndRefetched(page, api, before)
  await expect.poll(() => downloads).toEqual(['เอกสารโอนสินค้า_REP261226001.xlsx'])
  api.assertNoLeak()
})

test('ไม่ผ่านทุกใบ → หน้าต่างและใบที่เลือกยังอยู่ ไม่ออกเอกสาร', async ({ page }) => {
  const { api, downloads, modal, submit } = await openTransferModal(page, {
    transfer: transferred([], [error(1, 'โปรดทำรายการบัตรต้นทุนก่อน'), error(2, 'หลอมแล้ว')])
  })
  const before = searches(api)
  await confirmTransfer(page, submit)

  await expect(page.locator('.swal2-title')).toHaveText('โอนไม่สำเร็จ')
  await expect(page.locator('.swal2-html-container')).toContainText('ครั้งนี้ไม่มีใบงานไหนถูกโอน')
  await page.locator('.swal2-confirm').click()

  await expect(page.locator('.swal2-popup')).toHaveCount(0)
  await expect(modal).toContainText('จำนวนที่เลือก 2 รายการ')
  expect(api.callsTo('StockProduct/PlanReceiptList')).toHaveLength(0)
  expect(searches(api)).toBe(before)
  expect(downloads).toEqual([])
  api.assertNoLeak()
})

test('โอนแล้วแต่ export ล้ม → ปิด รีเฟรช และเตือนว่าออกเอกสารไม่ได้', async ({ page }) => {
  const { api, downloads, submit } = await openTransferModal(page, {
    transfer: transferred([1, 2]),
    receiptList: { status: 500, body: { message: 'E2E export ล้ม' } }
  })
  const before = searches(api)
  await confirmTransfer(page, submit)

  await expect(page.locator('.swal2-title')).toHaveText('โอนแล้ว แต่ออกเอกสารไม่ได้')
  const body = page.locator('.swal2-html-container')
  await expect(body).toContainText('เลขที่ใบโอน: PLT261226012')
  await expect(body).toContainText('เลขที่รับสินค้า: REP261226001 ถึง REP261226002')
  await expect(body).toContainText('ดูรายการที่โอนได้ที่เมนู "ติดตามแผนโอนงาน"')
  await expectClosedAndRefetched(page, api, before)
  expect(downloads).toEqual([])
  api.assertNoLeak()
})

test('เลือกเกิน 100 ใบ → เตือน ไม่ขึ้นกล่องยืนยัน ไม่ยิง API', async ({ page }) => {
  const { api, submit } = await openTransferModal(page, { count: 101, transfer: transferred([1]) })
  await submit.click()

  await expect(page.locator('.swal2-title')).toHaveText('รายการเลือกเกินจำนวนสูงสุด')
  await expect(page.locator('.swal2-html-container')).toHaveText(
    'เลือกไว้ 101 ใบ โอนได้ครั้งละไม่เกิน 100 ใบ'
  )
  await expect(page.locator('.swal2-cancel')).toBeHidden()
  await page.locator('.swal2-confirm').click()
  await expect(page.locator('.swal2-popup')).toHaveCount(0)
  expect(api.callsTo('Production/Plan/Transfer')).toHaveLength(0)
  api.assertNoLeak()
})
