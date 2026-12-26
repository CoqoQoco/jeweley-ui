import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// แก้ใบเบิกผสมทอง (/plan-gold-tracking): แถวที่โหลดแผนผลิตเดิมไม่ได้ต้องเตือน + บันทึกไม่ได้จนกว่าจะเลือก WO ใหม่
// ถ้าพัง (productionPlan = {}) UpdateGoldCost ถูกยิงด้วย id undefined → API ตอบ "ไม่พบแผนผลิต"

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

async function openEditModal(page) {
  await seedAuth(page, { permissions: ['dashboard', 'production:view', 'production:edit'] })
  await page.goto('/plan-gold-tracking')
  await page.locator('button[type="submit"]:has(i.bi-search)').click()
  await page.locator('button:has(i.bi-brush)').first().click()
}

function mocks() {
  return {
    'Master/MasterGold': [{ code: 'YG', description: 'ทองเหลือง E2E' }],
    'Master/MasterGoldSize': [{ code: '90', description: '90%' }],
    'ProductionPlanCost/ListGoldCost': { data: [SLIP], total: 1 },
    'ProductionPlan/ProductionPlanSearchByProductionPlanId': { data: [WO], total: 1 },
    'ProductionPlanCost/UpdateGoldCost': { success: true }
  }
}

test('แผนผลิตเดิมโหลดไม่ได้ → เตือนรายชื่อ WO และบันทึกไม่ได้ ขึ้นเลขแถว ไม่ยิง UpdateGoldCost', async ({ page }) => {
  const api = await installApiMocks(page, mocks())
  await openEditModal(page)

  await expect(page.locator('.swal2-html-container')).toContainText('WO88-002')
  await page.locator('.swal2-confirm').click()
  await expect(page.locator('.p-autocomplete.cell-invalid')).toHaveCount(1)

  await page.locator('button[type="submit"][form="gold-update-form"]').click()
  await expect(page.locator('.swal2-html-container')).toContainText('แถวที่ 2 ยังไม่ได้เลือก WO')
  await page.locator('.swal2-confirm').click()

  await expect(page.locator('.p-autocomplete.cell-invalid')).toHaveCount(1)
  await expect(page.locator('.p-autocomplete.cell-invalid input')).toBeFocused()
  expect(api.callsTo('ProductionPlanCost/UpdateGoldCost')).toHaveLength(0)
  api.assertNoLeak()
})

test('โหลดแผนผลิตเดิมได้ครบ → UpdateGoldCost ส่ง id ของแผนที่เลือก', async ({ page }) => {
  const api = await installApiMocks(page, {
    ...mocks(),
    'ProductionPlan/ProductionPlanSearchByProductionPlanId': { data: [WO, { ...WO, id: 777, wo: 'WO88', woNumber: '002', woText: 'WO88002' }], total: 2 }
  })
  await openEditModal(page)
  await page.locator('button[type="submit"][form="gold-update-form"]').click()
  await page.locator('.swal2-confirm').click()

  await expect.poll(() => api.callsTo('ProductionPlanCost/UpdateGoldCost').length).toBe(1)
  const body = api.callsTo('ProductionPlanCost/UpdateGoldCost')[0].body
  expect(body.items.map((x) => x.id)).toEqual([501, 777])
  api.assertNoLeak()
})

const ALL_WOS = {
  data: [WO, { ...WO, id: 777, wo: 'WO88', woNumber: '002', woText: 'WO88002' }],
  total: 2
}
const MELTED = { id: 501, wo: 'WO99', woNumber: 1, woText: 'WO991' }
const FAILED = { id: 777, wo: 'WO88', woNumber: 2, woText: 'WO882', message: 'ไม่พบใบงาน E2E' }

async function saveEdit(page, response) {
  const api = await installApiMocks(page, {
    ...mocks(),
    'ProductionPlan/ProductionPlanSearchByProductionPlanId': ALL_WOS,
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
      'ให้ตรวจสอบขั้นตอนของใบงานที่หน้าติดตามงานผลิต'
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
