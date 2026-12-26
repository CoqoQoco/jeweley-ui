import fs from 'node:fs'
import { test, expect } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'
import { buildInvoiceFixture, INVOICE_PAGE_MOCKS } from './fixtures/invoice.js'

// ใบแจ้งหนี้ A4 เลือกราคา/VAT ได้ (TK202612260011) — ตรวจตัวเลขจากข้อความในไฟล์ PDF ที่ดาวน์โหลดจริง
// ถ้าพัง ยอดบนเอกสารที่ส่งลูกค้าเพี้ยน

const LINES = [
  { stockNumber: 'E2E-A1', price: 7500 },
  { stockNumber: 'E2E-A2', price: 7500 },
  { stockNumber: 'E2E-A3', price: 8300 }
]

async function openA4Drawer(page) {
  const fx = buildInvoiceFixture({ vatIncluded: true, lines: LINES })
  fx.invoice.customerName = 'ลูกค้าทดสอบ'
  const api = await installApiMocks(page, {
    ...INVOICE_PAGE_MOCKS,
    'Invoice/Get': fx.invoice,
    'SaleOrder/Get': fx.saleOrder,
    'Invoice/PrintLog/List': { data: [], total: 0 },
    'PrintLayout/company': { layoutJson: null },
    'Invoice/PrintLog/Create': {}
  })
  await seedAuth(page)
  await page.goto('/invoice-detail?invoiceNumber=' + fx.invoice.invoiceNumber)
  await page.getByRole('button', { name: 'พิมพ์ใบแจ้งหนี้' }).first().click()
  const drawer = page.locator('.invoice-confirm-print-container')
  await drawer.waitFor()
  await drawer.getByText('A4 (มาตรฐาน)', { exact: true }).click()
  return { api, drawer }
}

async function printAndReadPdf(page, api) {
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'พิมพ์เอกสาร' }).click()
  const file = await downloading
  const pdf = await getDocument({ data: new Uint8Array(fs.readFileSync(await file.path())) }).promise
  const texts = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const content = await (await pdf.getPage(n)).getTextContent()
    texts.push(...content.items.map((i) => i.str))
  }
  const body = api.callsTo('Invoice/PrintLog/Create')[0].body
  return { text: texts.join(' ').replace(/\s+/g, ' '), log: JSON.parse(body.data) }
}

test.describe('ใบแจ้งหนี้ A4 ตัวเลือกราคา/VAT', () => {
  test('ค่าตั้งต้นของใบราคารวม VAT: −VAT 7% ล็อก ยอด 23,300.01', async ({ page }) => {
    const { api, drawer } = await openA4Drawer(page)
    await expect(drawer.getByText('ใบนี้ราคารวม VAT แล้ว ใช้ 7% ตามใบ')).toBeVisible()
    await expect(drawer.locator('.bill-mismatch-warning')).toHaveCount(0)
    const { text, log } = await printAndReadPdf(page, api)
    for (const v of ['7,009.35', '7,757.01', '21,775.71', 'VAT (7%)', '1,524.30', '23,300.01']) {
      expect(text).toContain(v)
    }
    expect(log).toMatchObject({ unitPriceMode: 'subVat', unitVatPercent: 7, showVat: true, summaryVatPercent: 7, printedTotal: 23300.01 })
    api.assertNoLeak()
  })

  test('ราคาป้าย: ปิด VAT ท้ายใบให้ ยอด 23,300.00 ไม่มีคำเตือน', async ({ page }) => {
    const { api, drawer } = await openA4Drawer(page)
    await drawer.getByText('ราคาป้าย', { exact: true }).click()
    await expect(drawer.locator('.bill-mismatch-warning')).toHaveCount(0)
    const { text, log } = await printAndReadPdf(page, api)
    for (const v of ['7,500.00', '8,300.00', '23,300.00']) expect(text).toContain(v)
    expect(text).not.toContain('VAT (7%)')
    expect(text).not.toContain('23,300.01')
    expect(log).toMatchObject({ unitPriceMode: 'tag', showVat: false, printedTotal: 23300 })
    api.assertNoLeak()
  })

  test('ราคาป้าย + VAT 7%: ขึ้นเตือน 24,931.00 และกดปิด VAT ท้ายบิลแล้วหาย', async ({ page }) => {
    const { api, drawer } = await openA4Drawer(page)
    await drawer.getByText('ราคาป้าย', { exact: true }).click()
    await drawer.locator('.bill-element-group').filter({ hasText: 'VAT สรุป' }).getByText('VAT', { exact: true }).click()
    const warning = drawer.locator('.bill-mismatch-warning')
    await expect(warning).toContainText('ยอดรวมบนใบ 24,931.00 ไม่ตรงกับยอดใบแจ้งหนี้ 23,300.01')
    await warning.getByRole('button', { name: 'ปิด VAT ท้ายบิล' }).click()
    await expect(warning).toHaveCount(0)
    const { log } = await printAndReadPdf(page, api)
    expect(log).toMatchObject({ unitPriceMode: 'tag', showVat: false, printedTotal: 23300 })
    api.assertNoLeak()
  })

  test('แบบ summary ใบยังไม่จ่าย ราคาป้าย: ทุกยอดบนใบเป็น 23,300.00', async ({ page }) => {
    const { api, drawer } = await openA4Drawer(page)
    await drawer.locator('.p-dropdown, .p-select').filter({ hasText: 'มาตรฐาน' }).click()
    await page.getByRole('option', { name: 'มาตรฐาน 2' }).click()
    await drawer.getByText('ราคาป้าย', { exact: true }).click()
    const { text, log } = await printAndReadPdf(page, api)
    for (const v of ['This Invoice', 'Total Owed', 'NET PAYABLE']) expect(text).toContain(v)
    // This Invoice, Total Owed, Sub Total, Invoice Total, Net Payable
    expect(text.match(/23,300\.00/g).length).toBeGreaterThanOrEqual(5)
    expect(text).not.toContain('23,300.01')
    expect(api.callsTo('Invoice/PrintLog/Create')[0].body.paperType).toBe('a4-summary')
    expect(log).toMatchObject({ unitPriceMode: 'tag', showVat: false, printedTotal: 23300 })
    api.assertNoLeak()
  })
})
