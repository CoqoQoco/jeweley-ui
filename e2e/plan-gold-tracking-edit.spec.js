import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// แก้ใบเบิกผสมทอง (/plan-gold-tracking): รายการต้องขึ้นครบทันทีจากเลขใบงานที่มากับใบ และแถวที่ไม่ได้เลือก WO ต้องบันทึกไม่ได้
// ถ้าพัง รายการหายจากฟอร์ม แล้วการบันทึกจะให้ API ลบรายการเดิมทั้งหมด

const WO = { id: 501, wo: 'WO99', woNumber: '001', woText: 'WO99001', statusName: 'หล่อ', mold: 'M-E2E' }
const SLIP = {
  bookNo: '1',
  no: '1',
  runningNumber: 'GC-E2E-1',
  assignDate: '2026-12-01T00:00:00',
  goldCode: 'YG',
  goldSizeCode: '90',
  goldName: 'ทองเหลือง E2E',
  goldSizeName: '90%',
  cost: 100,
  goldReceipt: 'E2E',
  items: [
    { productionPlanId: 'WO99-001', returnWeight: 1.5, returnQTY: 1, remark: '' },
    { productionPlanId: 'WO88-002', returnWeight: 2, returnQTY: 1, remark: '' }
  ]
}

async function openList(page) {
  await seedAuth(page, { permissions: ['dashboard', 'production:view', 'production:edit'] })
  await page.goto('/plan-gold-tracking')
  await page.locator('button[type="submit"]:has(i.bi-search)').click()
}

async function openEditModal(page) {
  await openList(page)
  await page.locator('button:has(i.bi-brush)').first().click()
}

const SAVE = 'button[type="submit"][form="gold-update-form"]'
const SEARCH = 'ProductionPlan/ProductionPlanSearchByProductionPlanId'
const UPDATE = 'ProductionPlanCost/UpdateGoldCost'

const MANY_ITEMS = Array.from({ length: 20 }, (_, i) => ({
  productionPlanId: `WO99-${i + 1}`,
  returnWeight: 1.5,
  returnQTY: 1,
  remark: ''
}))

function slipMocks(items, extra = {}) {
  return {
    ...mocks(),
    'ProductionPlanCost/ListGoldCost': { data: [{ ...SLIP, returnCastBodyWeightTotal: 30, items }], total: 1 },
    ...extra
  }
}

const woInputs = (page) => page.locator('#gold-update-form .p-datatable-tbody .p-autocomplete input')

function mocks() {
  return {
    'Master/MasterGold': [{ code: 'YG', description: 'ทองเหลือง E2E' }],
    'Master/MasterGoldSize': [{ code: '90', description: '90%' }],
    'ProductionPlanCost/ListGoldCost': { data: [SLIP], total: 1 },
    'ProductionPlanCost/UpdateGoldCost': { success: true }
  }
}

test('แถวที่ไม่ได้เลือก WO (เลขใบงานในใบผิดรูป) → บันทึกไม่ได้ ขึ้นเลขแถว ไม่ยิง UpdateGoldCost', async ({ page }) => {
  const api = await installApiMocks(page, slipMocks([SLIP.items[0], { ...SLIP.items[1], productionPlanId: 'WO88' }]))
  await openEditModal(page)

  await expect(woInputs(page)).toHaveCount(2)
  await expect(page.locator('.p-autocomplete.cell-invalid')).toHaveCount(1)
  await expect(page.locator('.swal2-popup')).toHaveCount(0)

  await page.locator(SAVE).click()
  await expect(page.locator('.swal2-html-container')).toContainText('แถวที่ 2 ยังไม่ได้เลือก WO')
  await page.locator('.swal2-confirm').click()

  await expect(page.locator('.p-autocomplete.cell-invalid')).toHaveCount(1)
  await expect(page.locator('.p-autocomplete.cell-invalid input')).toBeFocused()
  expect(api.callsTo(UPDATE)).toHaveLength(0)
  api.assertNoLeak()
})

test('พิมพ์ค้างในช่อง WO โดยไม่เลือกจากรายการ → บันทึกไม่ได้', async ({ page }) => {
  const api = await installApiMocks(page, slipMocks(SLIP.items, { [SEARCH]: { data: [], total: 0 } }))
  await openEditModal(page)

  await woInputs(page).nth(1).fill('ZZ')
  await page.locator(SAVE).click()
  await expect(page.locator('.swal2-html-container')).toContainText('แถวที่ 2 ยังไม่ได้เลือก WO')
  expect(api.callsTo(UPDATE)).toHaveLength(0)
  api.assertNoLeak()
})

test('ใบ 20 แถว → เห็นครบโดยไม่ค้นใบงาน แก้ช่องอื่นแล้วบันทึก payload มีรายการครบ', async ({ page }) => {
  const api = await installApiMocks(page, slipMocks(MANY_ITEMS))
  await openEditModal(page)

  await expect(woInputs(page)).toHaveCount(20)
  await expect(woInputs(page).first()).toHaveValue('WO991')
  await expect(woInputs(page).last()).toHaveValue('WO9920')

  await page.locator('#gold-receive-by').fill('ช่าง E2E')
  await page.locator(SAVE).click()
  await page.locator('.swal2-confirm').click()

  await expect.poll(() => api.callsTo(UPDATE).length).toBe(1)
  const body = api.callsTo(UPDATE)[0].body
  expect(body.receiveBy).toBe('ช่าง E2E')
  expect(body.items.map((x) => x.productionPlanId)).toEqual(MANY_ITEMS.map((x) => x.productionPlanId))
  expect(body.items.every((x) => x.id === 0 && x.returnWeight === 1.5 && x.returnQTY === 1)).toBe(true)
  expect(api.callsTo(SEARCH)).toHaveLength(0)
  api.assertNoLeak()
})

test('เลือก WO ใหม่ในแถวเดิม → ส่ง id ของแผนที่เลือก แถวอื่นส่ง id 0', async ({ page }) => {
  const picked = { ...WO, id: 909, wo: 'WO77', woNumber: 3, woText: 'WO773' }
  const api = await installApiMocks(page, slipMocks(SLIP.items, { [SEARCH]: { data: [picked], total: 1 } }))
  await openEditModal(page)

  await woInputs(page).nth(1).fill('WO77')
  await page.getByText('WO77-3').click()
  await page.locator(SAVE).click()
  await page.locator('.swal2-confirm').click()

  await expect.poll(() => api.callsTo(UPDATE).length).toBe(1)
  expect(api.callsTo(UPDATE)[0].body.items.map((x) => [x.id, x.productionPlanId])).toEqual([
    [0, 'WO99-001'],
    [909, 'WO77-3']
  ])
  api.assertNoLeak()
})

test('ลบทุกแถวของใบเดิม → กล่องยืนยันเตือนว่ารายการเดิมจะถูกลบทั้งหมด', async ({ page }) => {
  const api = await installApiMocks(page, slipMocks(SLIP.items))
  await openEditModal(page)

  const remove = page.locator('#gold-update-form .p-datatable-tbody button:has(i.bi-trash-fill)')
  await expect(remove).toHaveCount(2)
  await remove.first().click()
  await remove.first().click()
  await page.locator(SAVE).click()
  await expect(page.locator('.swal2-html-container')).toContainText('รายการคืนตัวเรือนเดิม 2 รายการจะถูกลบทั้งหมด')
  expect(api.callsTo(UPDATE)).toHaveLength(0)
  api.assertNoLeak()
})

test('API ตอบ 400 → modal ยังเปิด ข้อมูลที่กรอกและรายการไม่หาย', async ({ page }) => {
  const message = 'ไม่พบข้อมูล --> แถวที่ 2: ไม่พบแผนผลิต WO88-002'
  const api = await installApiMocks(page, slipMocks(SLIP.items, { [UPDATE]: { status: 400, body: { message } } }))
  await openEditModal(page)

  await page.locator('#gold-receive-by').fill('ช่าง E2E')
  await page.locator(SAVE).click()
  await page.locator('.swal2-confirm').click()

  await expect(page.locator('.swal2-html-container')).toContainText('แถวที่ 2: ไม่พบแผนผลิต WO88-002')
  await page.locator('.swal2-confirm').click()

  await expect(page.locator('#gold-update-form')).toBeVisible()
  await expect(page.locator('#gold-receive-by')).toHaveValue('ช่าง E2E')
  await expect(woInputs(page)).toHaveCount(2)
  await expect(woInputs(page).nth(1)).toHaveValue('WO88002')
  expect(api.callsTo('ProductionPlanCost/ListGoldCost')).toHaveLength(1)
  api.assertNoLeak()
})

test('หน้าดูข้อมูลใบ 20 แถว → เห็นครบโดยไม่ค้นใบงาน', async ({ page }) => {
  const api = await installApiMocks(page, slipMocks(MANY_ITEMS))
  await openList(page)
  await page.locator('button:has(i.bi-clipboard2-data-fill)').first().click()

  for (const item of MANY_ITEMS) {
    await expect(page.getByText(item.productionPlanId, { exact: true })).toBeVisible()
  }
  expect(api.callsTo(SEARCH)).toHaveLength(0)
  api.assertNoLeak()
})

const MELTED = { id: 501, wo: 'WO99', woNumber: 1, woText: 'WO991' }
const FAILED = { id: 777, wo: 'WO88', woNumber: 2, woText: 'WO882', message: 'ไม่พบใบงาน E2E' }

async function saveEdit(page, response) {
  const api = await installApiMocks(page, {
    ...mocks(),
    'ProductionPlanCost/UpdateGoldCost': response
  })
  await openEditModal(page)
  await page.locator('button[type="submit"][form="gold-update-form"]').click()
  await page.locator('.swal2-confirm').click()
  return api
}

// ปิดกล่องผลลัพธ์แล้ว flow ต้องเหมือนเดิม: ปิด modal + โหลดรายการใหม่ ไม่มีกล่องที่สอง
async function expectClosedAndRefetched(page, api) {
  await page.locator('.swal2-confirm').click()
  await expect(page.locator('.swal2-popup')).toHaveCount(0)
  await expect(page.locator('#gold-update-form')).toBeHidden()
  await expect.poll(() => api.callsTo('ProductionPlanCost/ListGoldCost').length).toBe(2)
  api.assertNoLeak()
}

const WARNING_CASES = [
  {
    name: 'ใบงานหลอม',
    response: { message: 'success', meltedPlans: [MELTED], transferFailedPlans: [] },
    texts: ['ใบงานที่หลอมแล้ว (1 ใบ)', '• WO99-1', 'ถ้าเลือกใบงานผิด ให้แก้ไขใบเบิกนี้']
  },
  {
    name: 'ย้ายขั้นตอนไม่ได้',
    response: { message: 'success', meltedPlans: [], transferFailedPlans: [FAILED] },
    texts: [
      'ย้ายไปขั้นตอนถัดไปไม่ได้ (1 ใบ)',
      '• WO88-2 : ไม่พบใบงาน E2E',
      'ให้ตรวจสอบขั้นตอนของใบงานที่เมนู "ติดตามแผนงานผลิต"'
    ]
  }
]

for (const { name, response, texts } of WARNING_CASES) {
  test(`แก้ใบเบิก: ${name} → เตือนว่าบันทึกแล้ว กล่องเดียว`, async ({ page }) => {
    const api = await saveEdit(page, response)
    await expect(page.locator('.swal2-title')).toHaveText('บันทึกแล้ว มีใบงานต้องตรวจสอบ')
    for (const text of texts) await expect(page.locator('.swal2-html-container')).toContainText(text)
    await expectClosedAndRefetched(page, api)
  })
}

for (const [name, response] of [
  ['response รุ่นเดิม "success"', 'success'],
  ['ไม่มีเรื่องเตือน', { message: 'success', meltedPlans: [], transferFailedPlans: [] }]
]) {
  test(`แก้ใบเบิก: ${name} → สำเร็จตามเดิม`, async ({ page }) => {
    const api = await saveEdit(page, response)
    await expect(page.locator('.swal2-title')).toHaveText('สำเร็จ')
    await expectClosedAndRefetched(page, api)
  })
}
