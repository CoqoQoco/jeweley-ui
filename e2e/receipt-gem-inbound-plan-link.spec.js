import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// รับคืนพลอยแล้วเอาออกจากใบงาน (TK202611300001): พังแล้วสต็อกพลอยบวกซ้ำ หรือพลอยในใบงานไม่ถูกตัด
// mock ทั้งหมด (ห้ามยิง localhost:2001 จริง) — ไม่ติ๊ก = ส่ง request เหมือนเดิมทุกประการ

const PLAN = { productionPlanId: 11796, wo: '6911008', woNumber: '9', status: 70, statusName: 'คัดพลอย' }

const LINK_ITEM = {
  code: 'VS1GR09',
  receiveQty: 60,
  receiveWeight: 0.161,
  result: 'LINK_FULL',
  itemNo: 'G-11796-70261127001',
  outboundRunning: 'PIO261127030',
  rowQty: 60,
  rowWeight: 0.161,
  remainQty: 0,
  remainWeight: 0
}

const SCAN = {
  id: 1,
  code: 'VS1GR09',
  name: 'VS1GR09',
  quantity: 100,
  quantityOnProcess: 0,
  quantityWeight: 1,
  quantityWeightOnProcess: 0
}

async function openConfirm(page, preview, delayMs = 0) {
  const api = await installApiMocks(page, {
    'ReceiptAndIssueStockGem/Scan': SCAN,
    'ReceiptAndIssueStockGem/PreviewInboundPlanLink': async () => {
      if (delayMs) await new Promise((r) => setTimeout(r, delayMs))
      return preview
    },
    'ReceiptAndIssueStockGem/InboundGem': 'INB261130001'
  })
  await seedAuth(page, { permissions: ['dashboard', 'stock-gem:edit'] })
  await page.goto('/stock-gem-inbound')
  const scan = page.locator('#inputListStockID')
  await scan.fill('VS1GR09')
  await scan.press('Enter')
  const inputs = page.locator('.p-datatable tbody tr input[type=number]')
  await inputs.nth(0).fill('60')
  await inputs.nth(1).fill('0.161')
  await inputs.nth(2).fill('10')
  await page.getByRole('button', { name: 'ตรวจสอบรายการ' }).click()
  await page.locator('.p-dropdown').last().click()
  await page.getByRole('option', { name: 'พลอยคืน', exact: true }).click()
  return api
}

async function fillAndConfirm(page, api, job) {
  const form = page.locator('form').filter({ has: page.locator('input[type=password]') })
  const texts = form.locator('input[type=text]')
  await texts.nth(1).fill('คุณทดสอบ')
  await texts.nth(3).fill(job)
  await form.locator('input[type=password]').fill('1234')
}

test.describe('รับคืนพลอย -> เอาออกจากใบงาน', () => {
  test('แสดง preview + ไม่ติ๊ก -> request ไม่มี linkPlan', async ({ page }) => {
    const api = await openConfirm(page, { plan: PLAN, planIssue: null, items: [LINK_ITEM] })
    await fillAndConfirm(page, api, '6911008-9')

    const box = page.getByTestId('plan-link-box')
    await expect(box).toContainText('เอาออกจากใบงาน 6911008-9')
    await expect(box).toContainText('VS1GR09')
    await expect(box).toContainText('ทั้งแถว')
    await expect(box.locator('input[type=checkbox]')).not.toBeChecked()

    await page.getByRole('button', { name: 'ยืนยัน' }).click()
    await expect.poll(() => api.callsTo('ReceiptAndIssueStockGem/InboundGem').length).toBe(1)
    const body = api.callsTo('ReceiptAndIssueStockGem/InboundGem')[0].body
    expect(body).not.toHaveProperty('linkPlan')
    expect(body).not.toHaveProperty('expectedLinks')
    api.assertNoLeak()
  })

  test('ติ๊ก -> request มี linkPlan + expectedLinks', async ({ page }) => {
    const api = await openConfirm(page, { plan: PLAN, planIssue: null, items: [LINK_ITEM] })
    await fillAndConfirm(page, api, '6911008-9')

    const box = page.getByTestId('plan-link-box')
    await expect(box).toBeVisible()
    await box.getByText('เอาพลอยรายการนี้ออกจากใบงานด้วย').click()
    await expect(box.locator('input[type=checkbox]')).toBeChecked()

    await page.getByRole('button', { name: 'ยืนยัน' }).click()
    await expect.poll(() => api.callsTo('ReceiptAndIssueStockGem/InboundGem').length).toBe(1)
    const body = api.callsTo('ReceiptAndIssueStockGem/InboundGem')[0].body
    expect(body.linkPlan).toBe(true)
    expect(body.expectedLinks).toEqual([
      { itemNo: 'G-11796-70261127001', code: 'VS1GR09', expectedQty: 60, expectedWeight: 0.161 }
    ])
    await expect(page.locator('.swal2-html-container')).toContainText('เอาออกจากใบงานแล้ว 1 รายการ')
    await expect(page.locator('.swal2-html-container')).toContainText('ต้องตีราคาใหม่')
    api.assertNoLeak()
  })

  test('ใบงานสำเร็จแล้ว -> แสดงข้อความ ไม่มี checkbox', async ({ page }) => {
    const api = await openConfirm(page, {
      plan: { ...PLAN, status: 100, statusName: 'สำเร็จ' },
      planIssue: 'COMPLETED',
      items: []
    })
    await fillAndConfirm(page, api, '6911008-9')

    await expect(page.getByTestId('plan-link-issue')).toContainText('ใบงานสำเร็จแล้ว ต้องแจ้ง Admin')
    await expect(page.getByTestId('plan-link-box')).toHaveCount(0)
    await expect(page.locator('form input[type=checkbox]')).toHaveCount(0)
    api.assertNoLeak()
  })

  test('ปุ่มยืนยันถูก disable ระหว่างรอ preview แล้วกลับมากดได้', async ({ page }) => {
    const api = await openConfirm(page, { plan: PLAN, planIssue: null, items: [LINK_ITEM] }, 1500)
    await fillAndConfirm(page, api, '6911008-9')

    const confirm = page.getByRole('button', { name: 'ยืนยัน' })
    await expect(confirm).toBeDisabled()
    await expect(page.getByTestId('plan-link-box')).toBeVisible()
    await expect(confirm).toBeEnabled()
  })

  test('preview ตอบ 500 -> ไม่มี error modal และบันทึกได้เหมือนเดิม', async ({ page }) => {
    const api = await openConfirm(page, { status: 500, body: { message: 'boom' } })
    await fillAndConfirm(page, api, '6911008-9')

    await expect.poll(() => api.callsTo('ReceiptAndIssueStockGem/PreviewInboundPlanLink').length).toBe(1)
    await expect(page.getByTestId('plan-link-box')).toHaveCount(0)
    await expect(page.locator('.swal2-popup')).toHaveCount(0)

    await page.getByRole('button', { name: 'ยืนยัน' }).click()
    await expect.poll(() => api.callsTo('ReceiptAndIssueStockGem/InboundGem').length).toBe(1)
    const body = api.callsTo('ReceiptAndIssueStockGem/InboundGem')[0].body
    expect(body).not.toHaveProperty('linkPlan')
    expect(body).not.toHaveProperty('expectedLinks')
    api.assertNoLeak()
  })
})
