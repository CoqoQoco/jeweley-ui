import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// ใบส่งออก-งานแฟร์ "เพิ่มทั้งหมดตามเงื่อนไขที่ค้น" — ถ้าเงื่อนไขที่ส่งไปไม่ตรงกับที่ผู้ใช้เห็นในตาราง
// จะดึงสินค้าผิดชิ้นเข้าใบส่งออก (กระทบสต็อก/ราคา) ใช้ mock ทั้งหมด

const RUNNING = 'EX2612001'

const STOCK_ROWS = [
  { stockNumber: 'DK20H001', stockNumberOrigin: 'A0211X', productNumber: 'R08X50', productNameEn: 'Ring 1', productTypeName: 'Ring', productionType: 'YG', productionTypeSize: '18K', location: 'A1' },
  { stockNumber: 'DK20H002', stockNumberOrigin: 'A0211Y', productNumber: 'R08X50', productNameEn: 'Ring 2', productTypeName: 'Ring', productionType: 'YG', productionTypeSize: '18K', location: 'A1' }
]

test('เพิ่มทั้งหมดตามเงื่อนไข ส่ง search ที่กรอก + pieceStatus IN_STOCK และ stockNumbers ว่าง', async ({ page }) => {
  const api = await installApiMocks(page, {
    [`ExportShipment/Get/${RUNNING}`]: {
      running: RUNNING,
      documentNumber: 'EXP-001',
      customNumber: 'C-001',
      documentDate: '2026-12-01T00:00:00Z',
      consigneeName: 'Buyer',
      exchangeRate: 35,
      currency: 'USD',
      status: 1,
      statusName: 'Draft',
      items: []
    },
    'Master/MasterGold': [{ code: 'YG', nameTh: 'ทองเหลือง', nameEn: 'YG' }],
    'Master/MasterGoldSize': [{ code: '18K', nameTh: '18K', nameEn: '18K' }],
    'Master/MasterProductType': [{ code: 'R', description: 'Ring' }],
    'StockLocation/List': { data: [{ code: 'A1', nameTh: 'คลัง A1', isActive: true }], total: 1 },
    'StockProduct/List': { data: STOCK_ROWS, total: STOCK_ROWS.length },
    'ExportShipment/AddItems': { added: STOCK_ROWS.length, items: [] }
  })
  await seedAuth(page)
  await page.goto(`/sale/export-shipment/${RUNNING}`)

  await page.getByRole('button', { name: 'เพิ่มจากคลัง' }).click()

  const field = (label) => page.locator(`div:has(> span.title-text:text-is("${label}")) input`)
  await field('เลขที่ผลิต (เก่า)').fill('A0211')
  await field('รหัสสินค้า').fill('R08X50')

  await field('รหัสสินค้า').press('Enter')
  await expect(page.getByText('พบ 2 รายการ')).toBeVisible()

  await page.getByRole('button', { name: 'เพิ่มทั้งหมดตามเงื่อนไขที่ค้น' }).click()
  await page.locator('.swal2-confirm').click()

  await expect.poll(() => api.callsTo('ExportShipment/AddItems').length).toBe(1)
  const payload = api.callsTo('ExportShipment/AddItems')[0].body
  expect(payload.running).toBe(RUNNING)
  expect(payload.stockNumbers).toEqual([])
  expect(payload.search).toMatchObject({
    stockNumberOrigin: 'A0211',
    productNumber: 'R08X50',
    pieceStatus: 'IN_STOCK'
  })

  expect(payload.filter).toBeTruthy()
  expect(payload.filter.stockNumberOrigin).toBe('A0211')

  api.assertNoLeak()
})
