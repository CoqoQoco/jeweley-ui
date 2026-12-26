import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// สลิป Gold Loss: ช่องรับคืนทองคือเงินที่จ่ายช่าง
// ถ้าพัง ขนาดที่ไม่มีงานจะกรอกคืนไม่ได้ ราคาที่พิมพ์เพี้ยน หรือค่าของใบก่อนติดไปใบถัดไป

const job = (id, gold, goldSize, goldLossPrice) => ({
  id,
  itemNo: 1,
  wo: `WO${id}`,
  woNumber: '1',
  isGoldLoss: true,
  gold,
  goldSize,
  jobDate: '2026-12-01T00:00:00',
  goldWeightSend: 10,
  goldWeightCheck: 9,
  lossPercent: 1,
  goldLossPrice
})

const WITH_SILVER = [job(1, 'YG', '18K', 2350), job(2, 'YG', '14K', 1750), job(3, 'SV', null, 40)]
const NO_SILVER = [job(1, 'YG', '18K', 2350), job(2, 'YG', '14K', 1750)]

const SAVE = 'Worker/CreateGoldLossSlip'

async function openWorker(page, items, saveResult = { documentNo: 'GLS-E2E-1', items: [], goldReturnItems: [] }, beforeGoto) {
  const api = await installApiMocks(page, {
    'Worker/Search': { data: [{ code: 'B099', nameTh: 'ช่าง E2E' }], total: 1 },
    'Worker/SearchWorkerWages': { items },
    [SAVE]: saveResult
  })
  await seedAuth(page, { permissions: ['dashboard', 'worker:view'] })
  await beforeGoto?.()
  await page.goto('/worker-daily-wages/B099')
  // created() ตั้ง form ทับหลัง Worker/Search ตอบ — รอชื่อช่างขึ้นก่อนค่อยเลือกประเภท ไม่งั้นค่าถูกรีเซ็ต
  await expect(page.getByText('B099 - ช่าง E2E').first()).toBeVisible({ timeout: 20000 })

  await page.locator('.p-dropdown').filter({ hasText: 'ค่าแรง' }).click()
  await page.getByRole('option').last().click()
  await page.locator('form button[type="submit"]').click()
  await expect(page.getByText('WO1 - 1')).toBeVisible()
  return api
}

const openSlip = async (page) => {
  await page.getByRole('button', { name: /สำเร็จ/ }).first().click()
  await expect(page.locator('.return-table')).toBeVisible()
}

const sizeCells = (page) => page.locator('.return-table tbody td:first-child')
const weightOf = (page, size) => page.getByLabel(`น้ำหนัก ${size}`, { exact: true })
const priceOf = (page, size) => page.getByLabel(`ราคา/กรัม ${size}`, { exact: true })
const save = (page) => page.getByRole('button', { name: /บันทึก & / }).click()
const cancel = (page) => page.getByRole('button', { name: 'ยกเลิก', exact: true }).click()

// ยอดในกล่องสรุปรวมบนจอ หาจากป้ายของแถว
const summaryOf = (page, label) =>
  page.locator('.summary-row').filter({ hasText: label }).locator('.summary-value')

async function retype(input, value) {
  await input.fill('')
  await input.pressSequentially(value, { delay: 30 })
}

test('เห็นครบ 4 ขนาด พิมพ์ราคาเองได้ตรง และ payload ถูกต้อง', async ({ page }) => {
  const api = await openWorker(page, WITH_SILVER)
  await openSlip(page)

  await expect(sizeCells(page)).toHaveText(['9K', '14K', '18K', 'Silver'])
  await expect(priceOf(page, '9K')).toHaveValue('1150')
  await expect(priceOf(page, '14K')).toHaveValue('1750')
  await expect(priceOf(page, '18K')).toHaveValue('2350')
  await expect(priceOf(page, 'Silver')).toHaveValue('40')

  await retype(priceOf(page, '9K'), '1200')
  await expect(priceOf(page, '9K')).toHaveValue('1200')
  await retype(priceOf(page, 'Silver'), '40.5')
  await expect(priceOf(page, 'Silver')).toHaveValue('40.5')
  await retype(weightOf(page, '9K'), '0.5')
  await retype(weightOf(page, 'Silver'), '2')

  // loss: 18K -0.91×2350 + 14K -0.91×1750 + เงิน -0.91×40 = -3,767.40 · คืน 600 + 81 = 681
  await expect(summaryOf(page, 'รวมเงิน loss')).toHaveText('-3,767.40')
  await expect(summaryOf(page, '(+) รับคืนทอง (เงิน)')).toHaveText('+ 681.00')
  await expect(summaryOf(page, 'ยอดสุทธิจ่ายช่าง')).toHaveText('-3,086.40')

  await save(page)
  await expect.poll(() => api.callsTo(SAVE).length).toBe(1)
  expect(api.callsTo(SAVE)[0].body.goldReturnItems).toEqual([
    { goldSize: '9K', weight: 0.5, pricePerGram: 1200, amount: 600, countInCalc: true },
    { goldSize: '14K', weight: 0, pricePerGram: 1750, amount: 0, countInCalc: true },
    { goldSize: '18K', weight: 0, pricePerGram: 2350, amount: 0, countInCalc: true },
    { goldSize: 'Silver', weight: 2, pricePerGram: 40.5, amount: 81, countInCalc: true }
  ])
  const sent = api.callsTo(SAVE)[0].body
  const returned = sent.goldReturnItems.reduce((sum, r) => sum + r.amount, 0)
  expect(returned).toBe(681)
  expect(sent.items.reduce((sum, i) => sum + i.moneyDiff, 0) + returned).toBeCloseTo(-3086.4, 2)

  api.assertNoLeak()
})

test('เอาติ๊กเข้าคิดออก ยอดบนจอไม่นับแถวนั้น และ payload ส่ง countInCalc=false', async ({ page }) => {
  const api = await openWorker(page, WITH_SILVER)
  await openSlip(page)

  await weightOf(page, '9K').fill('1')
  await weightOf(page, '18K').fill('2')
  await expect(summaryOf(page, '(+) รับคืนทอง (เงิน)')).toHaveText('+ 5,850.00')

  await page.locator('.return-table tbody tr').filter({ hasText: '18K' }).locator('.p-checkbox').click()
  await expect(summaryOf(page, '(+) รับคืนทอง (เงิน)')).toHaveText('+ 1,150.00')
  await expect(summaryOf(page, 'ยอดสุทธิจ่ายช่าง')).toHaveText('-2,617.40')

  await save(page)
  await expect.poll(() => api.callsTo(SAVE).length).toBe(1)
  const rows = api.callsTo(SAVE)[0].body.goldReturnItems
  expect(rows.find((r) => r.goldSize === '18K')).toMatchObject({ weight: 2, amount: 4700, countInCalc: false })
  expect(rows.find((r) => r.goldSize === '9K')).toMatchObject({ amount: 1150, countInCalc: true })

  api.assertNoLeak()
})

test('น้ำหนักติดลบในขนาดที่ไม่มีงาน เตือนระบุขนาดและไม่บันทึก แม้ไม่ติ๊กเข้าคิด', async ({ page }) => {
  const api = await openWorker(page, WITH_SILVER)
  await openSlip(page)

  await weightOf(page, '9K').fill('-1')
  await save(page)
  await expect(page.locator('.swal2-html-container')).toHaveText('น้ำหนักและราคา/กรัมของ 9K ต้องไม่ติดลบ')
  await page.locator('.swal2-confirm').click()

  await page.locator('.return-table tbody tr').filter({ hasText: '9K' }).locator('.p-checkbox').click()
  await save(page)
  await expect(page.locator('.swal2-html-container')).toHaveText('น้ำหนักและราคา/กรัมของ 9K ต้องไม่ติดลบ')
  expect(api.callsTo(SAVE)).toHaveLength(0)

  api.assertNoLeak()
})

test('มีน้ำหนักแต่ไม่มีราคา เตือนระบุขนาดและไม่บันทึก · ช่องที่ลบจนว่างไม่ทำให้ยอดเพี้ยน', async ({ page }) => {
  const api = await openWorker(page, WITH_SILVER)
  await openSlip(page)

  await weightOf(page, '9K').fill('1')
  await weightOf(page, '14K').fill('2')
  await weightOf(page, '14K').fill('')
  await priceOf(page, '9K').fill('')
  await expect(page.locator('.return-table').locator('xpath=..').locator('.summary-value')).toHaveText('0.00')
  await expect(page.getByText('NaN')).toHaveCount(0)

  await save(page)
  await expect(page.locator('.swal2-html-container')).toHaveText('กรุณาใส่ราคา/กรัมของ 9K')
  expect(api.callsTo(SAVE)).toHaveLength(0)

  api.assertNoLeak()
})

test('ใบที่ไม่มีเงิน ไม่ส่งแถว Silver และไม่มีสรุป SILVER', async ({ page }) => {
  const api = await openWorker(page, NO_SILVER)
  await openSlip(page)

  await expect(sizeCells(page)).toHaveText(['9K', '14K', '18K', 'Silver'])
  await expect(page.getByText('SILVER', { exact: true })).toHaveCount(0)

  await save(page)
  await expect.poll(() => api.callsTo(SAVE).length).toBe(1)
  expect(api.callsTo(SAVE)[0].body.goldReturnItems.map((r) => r.goldSize)).toEqual(['14K', '18K'])

  api.assertNoLeak()
})

test('ปิดโดยไม่บันทึก หรือบันทึกไม่สำเร็จ ยังเก็บค่าไว้ · บันทึกสำเร็จแล้วเปิดใหม่ถูกล้าง', async ({ page }) => {
  let fail = true
  const api = await openWorker(page, WITH_SILVER, () =>
    fail
      ? { status: 400, body: { message: 'บันทึกไม่สำเร็จ E2E' } }
      : { documentNo: 'GLS-E2E-1', items: [], goldReturnItems: [] }
  )
  await openSlip(page)
  await weightOf(page, '18K').fill('0.8')
  await priceOf(page, '9K').fill('1300')

  await cancel(page)
  await openSlip(page)
  await expect(weightOf(page, '18K')).toHaveValue('0.8')
  await expect(priceOf(page, '9K')).toHaveValue('1300')

  await save(page)
  await expect.poll(() => api.callsTo(SAVE).length).toBe(1)
  await page.locator('.swal2-confirm').click()
  await expect(weightOf(page, '18K')).toHaveValue('0.8')

  fail = false
  await save(page)
  await expect.poll(() => api.callsTo(SAVE).length).toBe(2)
  await page.locator('.swal2-confirm').click()
  await expect(page.locator('.return-table')).toBeHidden()

  await openSlip(page)
  await expect(weightOf(page, '18K')).toHaveValue('0')
  await expect(priceOf(page, '9K')).toHaveValue('1150')

  api.assertNoLeak()
})

test('เปลี่ยนช่วงวันที่แล้วเปิดใหม่ ค่าที่กรอกของช่วงเดิมถูกล้าง', async ({ page }) => {
  const api = await openWorker(page, WITH_SILVER)
  await openSlip(page)
  await weightOf(page, '18K').fill('0.8')
  await cancel(page)
  await expect(page.locator('.return-table')).toBeHidden()

  await page.locator('.filter-container-searchBar .p-calendar input').first().click()
  await page
    .locator('.p-datepicker-calendar td:not(.p-datepicker-other-month) span:not(.p-disabled):not(.p-highlight)')
    .first()
    .click()

  await openSlip(page)
  await expect(weightOf(page, '18K')).toHaveValue('0')

  api.assertNoLeak()
})

const noteOf = (page, size) =>
  page.locator('.return-table tbody tr').filter({ has: page.getByLabel(`น้ำหนัก ${size}`, { exact: true }) }).locator('.system-filled-note')

// จุดกึ่งกลางแนวตั้ง (px) ของแต่ละชิ้นในแถว
const rowCenters = (page) =>
  page.locator('.return-table tbody tr').evaluateAll((rows) =>
    rows.map((row) => {
      const mid = (el) => {
        const r = el.getBoundingClientRect()
        return Math.round((r.top + r.height / 2) * 100) / 100
      }
      const [weight, price] = row.querySelectorAll('input.form-control')
      return {
        size: mid(row.querySelector('td:nth-child(1) span')),
        weight: mid(weight),
        price: mid(price),
        total: mid(row.querySelector('td:nth-child(4) span')),
        checkbox: mid(row.querySelector('.p-checkbox-box'))
      }
    })
  )

for (const width of [1366, 1920]) {
  test(`แถวคืนทองอยู่แนวเดียวกันทั้งแถวที่มีและไม่มีป้าย (${width}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 1080 })
    const api = await openWorker(page, WITH_SILVER)
    await openSlip(page)
    await expect(noteOf(page, '9K')).toBeVisible()
    await expect(noteOf(page, '18K')).toHaveCount(0)

    const centers = await rowCenters(page)
    testInfo.annotations.push({ type: 'centers', description: JSON.stringify(centers) })
    for (const row of centers) {
      const values = Object.values(row)
      expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1)
    }

    api.assertNoLeak()
  })
}

test('ป้ายที่มาของราคา: แยกไม่มีงานกับงานไม่มีราคา และหายเมื่อผู้ใช้แก้หรือล้าง', async ({ page }) => {
  const api = await openWorker(page, [job(1, 'YG', '18K', 2350), job(2, 'YG', '14K', 0), job(3, 'SV', null, 40)])
  await openSlip(page)

  await expect(noteOf(page, '9K')).toHaveText('ราคาตั้งต้น (ไม่มีงาน 9K ในช่วงนี้)')
  await expect(noteOf(page, '14K')).toHaveText('ราคาตั้งต้น (งาน 14K ไม่มีราคา)')
  await expect(noteOf(page, '18K')).toHaveCount(0)
  await expect(noteOf(page, 'Silver')).toHaveCount(0)

  await retype(priceOf(page, '9K'), '1200')
  await expect(noteOf(page, '9K')).toHaveCount(0)
  await priceOf(page, '14K').fill('')
  await expect(noteOf(page, '14K')).toHaveCount(0)

  await cancel(page)
  await openSlip(page)
  await expect(priceOf(page, '9K')).toHaveValue('1200')
  await expect(priceOf(page, '14K')).toHaveValue('')
  await expect(page.locator('.system-filled-note')).toHaveCount(0)

  api.assertNoLeak()
})

test('คำเตือน: ทุกช่องที่ผิดมีกรอบ focus ช่องแรก แก้แล้วกรอบหาย เปิดใหม่ไม่ค้าง', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  const api = await openWorker(page, WITH_SILVER)
  await openSlip(page)
  const invalid = page.locator('.return-table .cell-invalid')

  await weightOf(page, '9K').fill('1')
  await priceOf(page, '9K').fill('')
  await weightOf(page, '18K').fill('-2')
  await expect(invalid).toHaveCount(0)

  await save(page)
  await expect(page.locator('.swal2-html-container')).toContainText('ต้องไม่ติดลบ')
  await expect(page.locator('.swal2-html-container')).toContainText('กรุณาใส่ราคา/กรัมของ 9K')
  await page.locator('.swal2-confirm').click()
  await expect(page.locator('.swal2-container')).toHaveCount(0)

  await expect(invalid).toHaveCount(2)
  await expect(priceOf(page, '9K')).toHaveClass(/cell-invalid/)
  await expect(weightOf(page, '18K')).toHaveClass(/cell-invalid/)
  // sweetalert คืน focus ช้า 100ms หลังปิด — รอให้พ้นก่อนยืนยันว่า focus ไม่ถูกแย่ง
  await page.waitForTimeout(300)
  await expect(priceOf(page, '9K')).toBeFocused()
  await expect(priceOf(page, '9K')).toBeInViewport()

  await priceOf(page, '9K').pressSequentially('1150')
  await expect(invalid).toHaveCount(1)

  await cancel(page)
  await openSlip(page)
  await expect(invalid).toHaveCount(0)
  expect(api.callsTo(SAVE)).toHaveLength(0)

  api.assertNoLeak()
})

test('สรุปแยกประเภทเรียง 9K, 14K, 18K, เงิน แล้วขนาดอื่น', async ({ page }) => {
  const api = await openWorker(page, [job(1, 'SV', null, 40), job(2, 'YG', '22K', 3000), job(3, 'YG', '18K', 2350), job(4, 'YG', '14K', 1750)])
  await openSlip(page)
  await weightOf(page, '9K').fill('1')

  const summary = page.locator('.section-card').filter({ hasText: 'สรุปแยกตามประเภททอง' })
  await expect(summary.locator('.p-datatable-tbody tr td:first-child')).toHaveText(['9K', '14K', '18K', 'SILVER', '22K'])

  api.assertNoLeak()
})

const slipped = (row) => ({ ...row, workerGoldLossSlipId: 9, workerGoldLossSlipDocumentNo: 'GLS-OLD' })

test('งานที่ออกใบแล้วยังให้ราคาแถวคืนได้ แต่เลือกลงใบใหม่ไม่ได้', async ({ page }) => {
  const api = await openWorker(page, [slipped(job(1, 'YG', '18K', 2350)), job(2, 'YG', '14K', 1750)])
  await openSlip(page)

  await expect(priceOf(page, '18K')).toHaveValue('2350')
  await expect(noteOf(page, '18K')).toHaveCount(0)
  await expect(noteOf(page, '9K')).toBeVisible()
  await expect(page.getByText('รวม (1/1')).toBeVisible()

  await save(page)
  await expect.poll(() => api.callsTo(SAVE).length).toBe(1)
  const body = api.callsTo(SAVE)[0].body
  expect(body.items.map((i) => i.productionPlanId)).toEqual([2])
  expect(body.goldReturnItems.map((r) => r.goldSize)).toEqual(['14K'])

  api.assertNoLeak()
})

test('งานที่ตัวกรองบนหน้าซ่อนไว้ยังให้ราคาแถวคืนได้ และไม่ถูกดึงเข้าใบ', async ({ page }) => {
  const api = await openWorker(page, [job(1, 'YG', '18K', 2350), job(2, 'YG', '14K', 1750)])
  await page.locator('.gold-type-filter-bar .p-multiselect').click()
  await page.getByRole('option', { name: 'YG - 14K' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('WO1 - 1')).toHaveCount(0)
  await openSlip(page)

  await expect(priceOf(page, '18K')).toHaveValue('2350')
  await expect(noteOf(page, '18K')).toHaveCount(0)
  await expect(page.getByText('รวม (1/1')).toBeVisible()

  api.assertNoLeak()
})

test('โมดัลโหลดช้า หน้ายังไม่ให้กดพิมพ์จนกว่าโมดัลพร้อม แล้วเปิดได้ครบ', async ({ page }) => {
  let release
  let requested
  const gate = new Promise((resolve) => (release = resolve))
  const held = new Promise((resolve) => (requested = resolve))
  const opening = openWorker(page, WITH_SILVER, undefined, () =>
    page.route(/gold-loss-slip-modal\.vue(\?t=\d+)?$/, async (route) => {
      requested()
      await gate
      await route.fallback()
    })
  )

  await held
  await expect(page.getByRole('button', { name: /สำเร็จ/ })).toHaveCount(0)
  release()
  const api = await opening
  await openSlip(page)

  await expect(page.getByText('รวม (3/3')).toBeVisible()
  await expect(priceOf(page, '18K')).toHaveValue('2350')

  api.assertNoLeak()
})
