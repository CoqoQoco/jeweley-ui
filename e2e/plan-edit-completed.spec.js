import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// แก้หัวใบงานที่สำเร็จแล้ว (/plan-order-tracking-update/:id): ค่าเดิมต้องเติมครบ มีหน้ายืนยัน + เหตุผล และเฉพาะผู้มีสิทธิ์
// ถ้าพัง ค่าใบงานที่คลังคัดลอกไป (ประเภทสินค้า สี/% ทอง) จะถูกล้างหรือเขียนผิด

const PLAN = {
  id: 11,
  wo: 'WO9001',
  woNumber: 24,
  status: 100,
  statusName: 'สำเร็จ',
  mold: 'MD-101',
  requestDate: '2026-09-30T00:00:00Z',
  customerNumber: 'C-001',
  customerType: 'L',
  productName: 'RING E2E',
  productNumber: 'DK9001A',
  productType: 'R',
  productQty: 4,
  productQtyUnit: 'PC.',
  productDetail: 'SQ 3.2 = 1',
  remark: null,
  gold: 'YG',
  goldSize: '9K'
}

const SAVE = 'ProductionPlan/ProductionPlanUpdateHeader'
const PREVIEW = 'ProductionPlan/ProductionPlanUpdateHeaderPreview'

const preview = (request, { body }) => ({
  isCompleted: true,
  isQtyLocked: false,
  receiptQty: 4,
  receivedQty: 4,
  changes: ['productType', 'gold', 'goldSize']
    .filter((field) => body[field] !== PLAN[field])
    .map((field) => ({ field, oldValue: PLAN[field], newValue: body[field] })),
  stocks: [
    { stockNumber: 'DK90K001', isChanged: true, changedFields: ['goldSize'], keptFields: [] },
    {
      stockNumber: 'DK90K002',
      isChanged: false,
      changedFields: [],
      keptFields: ['goldSize'],
      reason: 'มีการจองอยู่',
      reasonCode: 'RESERVED'
    }
  ],
  printLabelStockNumbers: ['DK90K001'],
  checkPriceStockNumbers: ['DK90K001'],
  materialColorMismatchStockNumbers: ['DK90K001'],
  warnings: ['คำเตือนจากระบบ E2E']
})

const mocks = (plan = PLAN) => ({
  'ProductionPlan/ProductionPlanGet': plan,
  'ProductionPlan/ProductionPlanMateriaGet': [],
  'Production/Bom/Get': [],
  'Production/Bom/Transaction': {},
  'ProductionPlanCost/ListGoldCostItem': { data: [] },
  'Master/MasterGold': [
    { code: 'YG', nameEn: 'YG', description: 'YG: ทองเหลือง' },
    { code: 'WG', nameEn: 'WG', description: 'WG: ทองขาว' }
  ],
  'Master/MasterGoldSize': [
    { nameEn: '9K', description: '9K' },
    { nameEn: '18K', description: '18K' }
  ],
  'Master/MasterProductType': [
    { code: 'R', nameTh: 'แหวน', description: 'R: แหวน' },
    { code: 'P', nameTh: 'จี้', description: 'P: จี้' }
  ],
  'Master/MasterCustomerType': [{ code: 'L', nameTh: 'ในประเทศ', description: 'L: ในประเทศ' }],
  'Master/MasterGem': [],
  'Master/MasterGemShape': [],
  'ProductionPlan/GetProductionPlanStatus': [],
  'jewelry-images/Mold/MD-101-Mold.png': {},
  [PREVIEW]: preview,
  [SAVE]: preview
})

async function openPlan(page, permissions, plan) {
  const api = await installApiMocks(page, mocks(plan))
  await seedAuth(page, { permissions: ['dashboard', 'production:view', ...permissions] })
  await page.goto('/plan-order-tracking-update/11')
  await expect(page.getByText('DK9001A')).toBeVisible()
  return api
}

const editButton = (page) => page.getByTestId('edit-plan-header')
const modalRoot = (page) => page.locator('.modal-container')

test('ผู้ไม่มี production:edit-completed ไม่เห็นปุ่มแก้ไขในใบที่สำเร็จแล้ว', async ({ page }) => {
  await openPlan(page, ['production:edit'])
  await expect(page.locator('button:has(i.bi-trash)')).toBeVisible()
  await expect(editButton(page)).toHaveCount(0)
})

test('ฟอร์มเติมค่าเดิม → แก้ % ทอง → ยืนยันพร้อมเหตุผล → บันทึกครั้งเดียว', async ({ page }) => {
  const api = await openPlan(page, ['production:edit', 'production:edit-completed'])
  await editButton(page).click()

  const modal = modalRoot(page)
  await expect(page.locator('#plan-edit-mold')).toHaveValue('MD-101')
  await expect(page.locator('#plan-edit-customer')).toHaveValue('C-001')
  await expect(modal).toContainText('L: ในประเทศ')
  await expect(modal).toContainText('R: แหวน')
  await expect(modal).toContainText('YG: ทองเหลือง')
  await expect(modal).toContainText('9K')
  await expect(page.getByTestId('completed-notice')).toBeVisible()

  await page.getByTestId('save-plan-header').click()
  await expect(page.locator('.swal2-popup')).toContainText('ยังไม่มีข้อมูลที่เปลี่ยน')
  await page.locator('.swal2-confirm').click()

  const choose = async (inputId, text) => {
    await modal.locator(`.p-dropdown:has(#${inputId})`).click()
    await page.locator('.p-dropdown-item', { hasText: text }).click()
  }
  await choose('plan-edit-product-type', 'P: จี้')
  await choose('plan-edit-gold', 'WG: ทองขาว')
  await choose('plan-edit-gold-size', '18K')
  await page.getByTestId('save-plan-header').click()

  await expect(page.getByTestId('change-table').first()).toContainText('18K')
  await expect(page.getByTestId('change-table').first()).toContainText('WG: ทองขาว')
  await expect(page.getByTestId('change-table').first()).toContainText('P: จี้')
  await expect(page.getByTestId('stock-table').first()).toContainText('DK90K002')
  await expect(page.getByTestId('stock-table').first()).toContainText('มีการจองอยู่')
  await expect(page.getByTestId('stock-table').first()).toContainText('จะไม่เปลี่ยนตามเองภายหลัง')
  await expect(modal).toContainText('ยังแสดงสีตามวัตถุดิบเดิม: DK90K001')
  await expect(modal).toContainText('คำเตือนจากระบบ E2E')

  await page.getByTestId('confirm-save').click()
  await expect(modal).toContainText('กรุณากรอกเหตุผล')
  expect(api.callsTo(SAVE)).toHaveLength(0)

  await page.locator('#plan-edit-reason').fill('กรอก % ทองผิด')
  await page.getByTestId('confirm-save').click()

  await expect(page.locator('.swal2-popup')).toContainText('ต้องพิมพ์ป้ายใหม่')
  expect(api.callsTo(SAVE)).toHaveLength(1)
  expect(api.callsTo(SAVE)[0].body).toMatchObject({
    reason: 'กรอก % ทองผิด',
    goldSize: '18K',
    gold: 'WG',
    productType: 'P',
    customerType: 'L',
    mold: 'MD-101'
  })
  api.assertNoLeak()
})
