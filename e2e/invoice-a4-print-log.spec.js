import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'
import { buildInvoiceFixture, INVOICE_PAGE_MOCKS } from './fixtures/invoice.js'

// ใบแจ้งหนี้ A4: ต้องบันทึกประวัติการพิมพ์สำเร็จก่อนจึงจะได้ไฟล์ (TK202612150007)

const LINES = [{ stockNumber: 'E2E-T1', price: 1000 }]
const SELLER = 'ผู้ขายทดสอบอีทูอี'

async function openA4Drawer(page, printLogCreate) {
  const fx = buildInvoiceFixture({ lines: LINES })
  fx.invoice.customerName = 'ลูกค้าทดสอบ'
  const api = await installApiMocks(page, {
    ...INVOICE_PAGE_MOCKS,
    'Invoice/Get': fx.invoice,
    'SaleOrder/Get': fx.saleOrder,
    'Invoice/PrintLog/List': { data: [], total: 0 },
    'PrintLayout/company': { layoutJson: null },
    'Invoice/PrintLog/Create': printLogCreate
  })
  await seedAuth(page)
  await page.goto('/invoice-detail?invoiceNumber=' + fx.invoice.invoiceNumber)
  await page.getByRole('button', { name: 'พิมพ์ใบแจ้งหนี้' }).first().click()
  const drawer = page.locator('.invoice-confirm-print-container')
  await drawer.waitFor()
  await drawer.getByText('A4 (มาตรฐาน)', { exact: true }).click()
  await drawer.getByPlaceholder('พนักงานขาย').fill(SELLER)
  return { api, drawer }
}

test.describe('ใบแจ้งหนี้ A4 กับประวัติการพิมพ์', () => {
  test('บันทึกประวัติสำเร็จ -> ได้ไฟล์ดาวน์โหลด และปิดหน้าต่าง', async ({ page }) => {
    const { api, drawer } = await openA4Drawer(page, {})
    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: 'พิมพ์เอกสาร' }).click()
    const file = await downloading
    expect(file.suggestedFilename()).toMatch(/^Invoice_INV-E2E-001_\d{8}\.pdf$/)
    expect(api.callsTo('Invoice/PrintLog/Create')).toHaveLength(1)
    await expect(drawer).toBeHidden()
    api.assertNoLeak()
  })

  test('บันทึกประวัติล้ม 500 -> ไม่มีไฟล์ หน้าต่างยังเปิดและค่าที่กรอกยังอยู่', async ({ page }) => {
    const { api, drawer } = await openA4Drawer(page, { status: 500, body: { message: 'boom' } })
    const downloads = []
    page.on('download', (d) => downloads.push(d))
    await page.getByRole('button', { name: 'พิมพ์เอกสาร' }).click()
    await expect(page.getByText('บันทึกประวัติการพิมพ์ไม่สำเร็จ จึงยังไม่ออกใบ')).toBeVisible()
    // รอเกินเวลาสร้าง PDF ปกติก่อนสรุปว่าไม่มีไฟล์
    await page.waitForTimeout(3000)
    expect(downloads).toHaveLength(0)
    await expect(drawer).toBeVisible()
    await expect(drawer.getByPlaceholder('พนักงานขาย')).toHaveValue(SELLER)
    expect(api.callsTo('Invoice/PrintLog/Create')).toHaveLength(1)
    api.assertNoLeak()
  })
})
