import { Buffer } from 'node:buffer'
import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'
import { buildInvoiceFixture, INVOICE_PAGE_MOCKS } from './fixtures/invoice.js'

// flow รับเงินใบแจ้งหนี้: พังแล้วเงินถูกบันทึกซ้ำหรือรับเกินโดยไม่มีที่มา
// ยอดใบ 1,000 THB -> เพดานรับรวม 1,100

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpa9gAAAABJRU5ErkJggg==',
  'base64'
)

const field = (body, name) => body.match(new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)\\r\\n`))?.[1]

/**
 * @param {Array<'ok'|'drop'|'slow'|'lost'>} outcomes ผลของการยิง Payment/Create ครั้งที่ 1, 2, ... (เกินรายการ = ok)
 *   lost = server บันทึกแล้ว (Invoice/Get รอบถัดไปมีรายการพร้อม key) แต่ response หาย
 * commitOk = ผล ok ใส่รายการลงใบด้วย
 */
async function setup(page, outcomes = [], { mobile = false, commitOk = false } = {}) {
  const fx = buildInvoiceFixture({ lines: [{ stockNumber: 'E2E-P1', price: 1000 }] })
  fx.invoice.grandTotalRounded = 1000
  const api = await installApiMocks(page, {
    ...INVOICE_PAGE_MOCKS,
    'Invoice/Get': fx.invoice,
    'SaleOrder/Get': fx.saleOrder
  })

  const posts = []
  let release
  const gate = new Promise((resolve) => (release = resolve))
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }

  // ใส่รายการที่ส่งครั้งที่ index ลงใบ เสมือน server บันทึกเสร็จ
  const commit = (index) => {
    const body = posts[index]
    fx.invoice.payments.push({
      running: `PAY-E2E-${index + 1}`,
      amount: Number(field(body, 'Amount')),
      paymentDate: field(body, 'PaymentDate'),
      payment: Number(field(body, 'Payment')),
      currencyUnit: 'THB',
      imagePath: body.includes('name="ReceiptImage"') ? `Payment/e2e-slip-${index + 1}.jpg` : null,
      idempotencyKey: field(body, 'IdempotencyKey')
    })
  }

  // รูปสลิปโหลดตรงจาก blob — ห้ามออกเน็ตจริง
  await page.route(/\.blob\.core\.windows\.net\//, (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PNG })
  )

  // route ที่ลงทีหลังชนะ catch-all ของ installApiMocks — ต้องจำลองเน็ตหลุดซึ่ง mock กลางทำไม่ได้
  await page.route('**/Invoice/Payment/Create', async (route) => {
    const request = route.request()
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })

    const body = request.postDataBuffer().toString('utf8')
    posts.push(body)
    const outcome = outcomes[posts.length - 1] || 'ok'
    if (outcome === 'lost') commit(posts.length - 1)
    if (outcome === 'drop' || outcome === 'lost') return route.abort('internetdisconnected')
    if (outcome === 'slow') await gate
    if (outcome === 'ok' && commitOk) commit(posts.length - 1)
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: cors,
      body: JSON.stringify({ paymentRunning: 'PAY-E2E-1', message: 'ok' })
    })
  })

  await seedAuth(page, mobile ? { permissions: ['dashboard', 'mobile:sale'] } : {})
  await page.goto(
    mobile ? `/mobile/sale/invoice/${fx.invoice.invoiceNumber}` : '/invoice-detail?invoiceNumber=' + fx.invoice.invoiceNumber
  )
  if (mobile) return { api, posts, commit }

  const form = page.locator('.payment-record-container')
  const openForm = async () => {
    await page.getByRole('button', { name: 'บันทึกการเก็บเงิน' }).click()
    await expect(form).toBeVisible()
  }
  const fill = async ({ amount, remark = '', method = 'เงินสด' }) => {
    await form.locator('.p-dropdown').click()
    await page.locator('.p-dropdown-item').filter({ hasText: method }).click()
    await form.locator('.amount-input-group input').fill(amount)
    await form.locator('textarea').fill(remark)
  }
  const save = form.locator('button.btn-main')
  const saveAndAdd = form.getByRole('button', { name: 'บันทึกและเพิ่มอีกประเภท' })
  const amountInput = form.locator('.amount-input-group input')
  const attachSlip = () =>
    form.locator('input[type="file"]').setInputFiles({ name: 'slip.png', mimeType: 'image/png', buffer: PNG })
  const dialog = page.locator('.swal2-popup')

  await openForm()
  return { api, posts, commit, release, form, openForm, fill, save, saveAndAdd, amountInput, attachSlip, dialog }
}

test.describe('รับชำระใบแจ้งหนี้ (เว็บ)', () => {
  test('กดซ้ำระหว่างรอยิงครั้งเดียว พร้อม IdempotencyKey', async ({ page }) => {
    const t = await setup(page, ['slow'])
    await t.fill({ amount: '500' })

    await t.save.evaluate((button) => {
      button.click()
      button.click()
    })
    await expect.poll(() => t.posts.length).toBe(1)
    await expect(t.save).toBeDisabled()
    t.release()

    await expect(t.form).toBeHidden()
    expect(t.posts).toHaveLength(1)
    expect(field(t.posts[0], 'IdempotencyKey')).toBeTruthy()
    expect(field(t.posts[0], 'AllowOverpay')).toBe('false')
    t.api.assertNoLeak()
  })

  test('เน็ตหลุด -> ปิดเปิดฟอร์มแล้วลองใหม่ ข้อมูล/สลิป/key เดิม · รายการถัดไปใช้ key ใหม่', async ({ page }) => {
    const t = await setup(page, ['drop'])
    await t.fill({ amount: '400', remark: 'งวดแรก' })
    await t.form.locator('input[type="file"]').setInputFiles({ name: 'slip.png', mimeType: 'image/png', buffer: PNG })
    await expect(t.form.locator('.preview-image')).toBeVisible()
    const date = await t.form.locator('.p-calendar input').inputValue()

    await t.save.click()
    // popup error ของ axios-helper ถูกแทนด้วยคำเตือนไม่รู้ผลใบเดียว
    await expect(t.dialog).toContainText('ยังไม่ทราบว่าบันทึกสำเร็จหรือไม่')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.dialog).toBeHidden()

    await t.form.getByRole('button', { name: 'ยกเลิก' }).click()
    await expect(t.form).toBeHidden()
    await page.getByRole('button', { name: 'บันทึกการเก็บเงิน' }).click()
    await expect(t.dialog).toContainText('ยังไม่ทราบว่าบันทึกสำเร็จหรือไม่')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.dialog).toBeHidden()
    await expect(t.form).toBeVisible()

    await expect(t.form.locator('.amount-input-group input')).toHaveValue('400')
    await expect(t.form.locator('textarea')).toHaveValue('งวดแรก')
    await expect(t.form.locator('.p-calendar input')).toHaveValue(date)
    await expect(t.form.locator('.preview-image')).toBeVisible()

    await t.save.click()
    await expect(t.form).toBeHidden()

    expect(t.posts).toHaveLength(2)
    for (const name of ['IdempotencyKey', 'InvoiceNumber', 'Amount', 'Payment', 'PaymentDate']) {
      expect(field(t.posts[1], name), name).toBe(field(t.posts[0], name))
    }
    expect(t.posts[1]).toContain('name="ReceiptImage"')

    await t.dialog.getByRole('button').filter({ visible: true }).first().click()
    await t.openForm()
    await t.fill({ amount: '100' })
    await t.save.click()
    await expect.poll(() => t.posts.length).toBe(3)
    expect(field(t.posts[2], 'IdempotencyKey')).not.toBe(field(t.posts[0], 'IdempotencyKey'))
    t.api.assertNoLeak()
  })

  test('รับเกินไม่มีหมายเหตุไม่ยิง · มีหมายเหตุยิงพร้อม AllowOverpay', async ({ page }) => {
    const t = await setup(page)
    await t.fill({ amount: '1050' })
    const remark = t.form.locator('textarea')
    await expect(remark).toHaveAttribute('placeholder', 'กรอกเหตุผลที่รับเกินยอดครับ')
    await expect(t.form.getByRole('alert')).toHaveCount(0)
    await t.save.click()
    await expect(t.form.getByRole('alert')).toContainText('กรุณากรอกหมายเหตุ')
    await expect(remark).toBeFocused()
    await expect(remark).toHaveAttribute('aria-invalid', 'true')
    await expect(t.dialog).toHaveCount(0)
    expect(t.posts).toHaveLength(0)

    await remark.fill('ลูกค้าปัดขึ้น')
    await expect(t.form.getByRole('alert')).toHaveCount(0)
    await t.save.click()
    await t.dialog.getByRole('button', { name: 'ยืนยัน' }).click()

    await expect.poll(() => t.posts.length).toBe(1)
    expect(field(t.posts[0], 'AllowOverpay')).toBe('true')
    expect(field(t.posts[0], 'Amount')).toBe('1050')
    t.api.assertNoLeak()
  })

  test('รับรวมเกิน 10% ไม่ยิงแม้มีหมายเหตุ', async ({ page }) => {
    const t = await setup(page)
    await t.fill({ amount: '1100.01', remark: 'ปัดขึ้น' })
    await t.save.click()

    await expect(t.dialog).toContainText('110%')
    await expect(t.dialog).toContainText('1,100.00')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.form).toBeVisible()
    expect(t.posts).toHaveLength(0)
    t.api.assertNoLeak()
  })

  test('server บันทึกแล้วแต่ response หาย รับเต็มยอด -> แจ้งสำเร็จ ไม่ยิงซ้ำ', async ({ page }) => {
    const t = await setup(page, ['lost'])
    await t.fill({ amount: '1000' })
    await t.save.click()

    await expect(t.dialog).toContainText('บันทึกการเก็บเงินสำเร็จ')
    await expect(t.dialog).toHaveCount(1)
    await expect(t.form).toBeHidden()
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    // ไม่มี popup error ค้างอยู่ใต้ popup สำเร็จ
    await expect(t.dialog).toBeHidden()
    expect(t.posts).toHaveLength(1)
    t.api.assertNoLeak()
  })

  test('server บันทึกแล้วแต่ response หาย รับบางส่วน -> งวดสองยอดเท่าเดิมใช้ key ใหม่', async ({ page }) => {
    const t = await setup(page, ['lost'])
    await t.fill({ amount: '400' })
    await t.save.click()
    await expect(t.dialog).toContainText('บันทึกการเก็บเงินสำเร็จ')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.form).toBeHidden()

    await t.openForm()
    await t.fill({ amount: '400' })
    await t.save.click()

    await expect.poll(() => t.posts.length).toBe(2)
    expect(field(t.posts[1], 'IdempotencyKey')).not.toBe(field(t.posts[0], 'IdempotencyKey'))
    t.api.assertNoLeak()
  })

  test('บันทึกเข้าระบบหลังการโหลดครั้งแรก -> กดบันทึกอีกครั้งได้คำเตือนรายการก่อนหน้า ไม่ยิงซ้ำ', async ({ page }) => {
    const t = await setup(page, ['drop'])
    await t.fill({ amount: '400' })
    await t.save.click()
    await expect(t.dialog).toContainText('ยังไม่ทราบว่าบันทึกสำเร็จหรือไม่')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.dialog).toBeHidden()

    t.commit(0)
    await t.save.click()

    await expect(t.dialog).toContainText('รายการที่กดบันทึกครั้งก่อนเข้าระบบแล้ว')
    await expect(t.form).toBeHidden()
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.dialog).toBeHidden()
    expect(t.posts).toHaveLength(1)
    t.api.assertNoLeak()
  })

  test('เงินสดแล้ว Alipay ต่อกัน: key ต่างกัน ยอดคงเหลือเติมถูก สลิปไม่ติดไปรายการถัดไป', async ({ page }) => {
    const t = await setup(page, [], { commitOk: true })
    await t.fill({ amount: '400' })
    await t.attachSlip()
    await expect(t.form.locator('.preview-image')).toBeVisible()
    await t.saveAndAdd.click()

    await expect(t.form.getByRole('status')).toContainText('400.00')
    await expect(t.form.getByRole('status')).toContainText('เหลืออีก 600.00')
    await expect(t.form.locator('.p-dropdown-label')).toBeFocused()
    await expect(t.form.getByRole('status')).toBeInViewport()
    await expect(t.form).toContainText('รับแล้ว 1 รายการ')
    await expect(t.amountInput).toHaveValue('600')
    await expect(t.form.locator('.preview-image')).toHaveCount(0)
    await expect(t.dialog).toHaveCount(0)

    await t.fill({ amount: '600', method: 'Alipay' })
    await t.saveAndAdd.click()

    // ครบยอด = ปิดฟอร์มเอง
    await expect(t.form).toBeHidden()
    await expect(t.dialog).toContainText('บันทึกการเก็บเงินสำเร็จ')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()

    expect(t.posts).toHaveLength(2)
    expect(t.posts.map((body) => field(body, 'Payment'))).toEqual(['1', '6'])
    expect(t.posts.map((body) => field(body, 'Amount'))).toEqual(['400', '600'])
    expect(field(t.posts[1], 'IdempotencyKey')).not.toBe(field(t.posts[0], 'IdempotencyKey'))
    expect(t.posts[0]).toContain('name="ReceiptImage"')
    expect(t.posts[1]).not.toContain('name="ReceiptImage"')

    await expect(page.locator('.payment-method-line')).toContainText('รับชำระด้วย: เงินสด (Cash), อาลีเพย์ (Alipay)')
    const slip = page.locator('.history-row .history-thumb img').first()
    await expect(slip).toHaveAttribute('src', /\.blob\.core\.windows\.net\/.+\/Payment\/e2e-slip-1\.jpg$/)
    t.api.assertNoLeak()
  })

  test('ปุ่มเพิ่มอีกประเภท + เน็ตหลุด -> คงฟอร์ม กดซ้ำด้วย key เดิมแล้วไปรายการถัดไป', async ({ page }) => {
    const t = await setup(page, ['drop'], { commitOk: true })
    await t.fill({ amount: '400' })
    await t.saveAndAdd.click()

    await expect(t.dialog).toContainText('ยังไม่ทราบว่าบันทึกสำเร็จหรือไม่')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.dialog).toBeHidden()
    await expect(t.amountInput).toHaveValue('400')

    await t.saveAndAdd.click()
    await expect(t.form.getByRole('status')).toContainText('เหลืออีก 600.00')
    await expect(t.amountInput).toHaveValue('600')
    expect(t.posts).toHaveLength(2)
    expect(field(t.posts[1], 'IdempotencyKey')).toBe(field(t.posts[0], 'IdempotencyKey'))
    t.api.assertNoLeak()
  })

  test('ปุ่มเพิ่มอีกประเภท + response หาย -> ฟอร์มล้างและเติมยอดใหม่ รายการถัดไปใช้ key ใหม่', async ({ page }) => {
    const t = await setup(page, ['lost'], { commitOk: true })
    await t.fill({ amount: '400' })
    await t.saveAndAdd.click()

    // popup สำเร็จต้องแทน popup error ของ axios-helper
    await expect(t.dialog).toContainText('บันทึกการเก็บเงินสำเร็จ')
    await t.dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(t.dialog).toBeHidden()

    await expect(t.form.getByRole('status')).toContainText('เหลืออีก 600.00')
    await expect(t.amountInput).toHaveValue('600')
    await expect(t.form.locator('.p-dropdown-label')).toContainText('-- เลือกวิธีการชำระ --')

    await t.fill({ amount: '100' })
    await t.save.click()
    await expect.poll(() => t.posts.length).toBe(2)
    expect(field(t.posts[1], 'IdempotencyKey')).not.toBe(field(t.posts[0], 'IdempotencyKey'))
    t.api.assertNoLeak()
  })
})

test.describe('รับชำระใบแจ้งหนี้ (มือถือ)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('เน็ตหลุดและโหลดใบใหม่ล้ม -> ปิดเปิด sheet แล้วลองใหม่ด้วย key และข้อมูลเดิม', async ({ page }) => {
    const t = await setup(page, ['drop'], { mobile: true })
    const sheet = page.locator('.payment-record-container')
    const openSheet = page.getByRole('button', { name: 'บันทึกรับเงิน' })
    const save = sheet.locator('button.btn-main')

    await openSheet.click()
    await sheet.locator('.p-dropdown').click()
    await page.locator('.p-dropdown-item').filter({ hasText: 'เงินสด' }).click()
    await sheet.locator('input[type="number"]').fill('400')
    await sheet.locator('textarea').fill('งวดแรก')

    await page.route('**/Invoice/Get', (route) =>
      route.request().method() === 'OPTIONS' ? route.fallback() : route.abort('internetdisconnected')
    )
    await save.click()
    await expect.poll(() => t.posts.length).toBe(1)

    const ok = page.locator('.swal2-popup').getByRole('button').filter({ visible: true }).first()
    await expect(page.locator('.swal2-popup')).toContainText('ยังไม่ทราบว่าบันทึกสำเร็จหรือไม่')
    await ok.click()
    await expect(page.locator('.swal2-popup')).toBeHidden()

    await sheet.getByRole('button', { name: 'ยกเลิก' }).click()
    await expect(sheet).toBeHidden()
    // เปิดใหม่ขณะยังไม่รู้ผล = ลองโหลดใบก่อน (ล้ม) แล้วยังเปิดฟอร์มให้ส่งซ้ำได้
    await openSheet.click()
    await expect(page.locator('.swal2-popup')).toContainText('ยังไม่ทราบว่าบันทึกสำเร็จหรือไม่')
    await ok.click()
    await expect(page.locator('.swal2-popup')).toBeHidden()
    await expect(sheet.locator('input[type="number"]')).toHaveValue('400')
    await expect(sheet.locator('textarea')).toHaveValue('งวดแรก')

    await save.click()
    await expect(sheet).toBeHidden()
    // โหลดใบยังล้มอยู่ แต่ popup สุดท้ายที่ผู้ใช้เห็นต้องเป็น "สำเร็จ" ไม่ใช่ error ทับ
    await expect(page.locator('.swal2-popup')).toContainText('บันทึกรับเงินเรียบร้อยแล้ว')
    expect(t.posts).toHaveLength(2)
    for (const name of ['IdempotencyKey', 'InvoiceNumber', 'Amount', 'Payment', 'PaymentDate']) {
      expect(field(t.posts[1], name), name).toBe(field(t.posts[0], name))
    }
    t.api.assertNoLeak()
  })

  test('บันทึกและเพิ่มอีกประเภท -> sheet เปิดค้าง เติมยอดคงเหลือ มีรูปย่อสลิปและวิธีที่รับจริง', async ({ page }) => {
    const t = await setup(page, [], { mobile: true, commitOk: true })
    const sheet = page.locator('.payment-record-container')

    await page.getByRole('button', { name: 'บันทึกรับเงิน' }).click()
    await sheet.locator('.p-dropdown').click()
    await page.locator('.p-dropdown-item').filter({ hasText: 'อาลีเพย์' }).click()
    await sheet.locator('input[type="number"]').fill('400')
    await sheet.locator('input[type="file"]').setInputFiles({ name: 'slip.png', mimeType: 'image/png', buffer: PNG })
    await expect(sheet.locator('.image-preview')).toBeVisible()
    await sheet.getByRole('button', { name: 'บันทึกและเพิ่มอีกประเภท' }).click()

    await expect(sheet.getByRole('status')).toContainText('เหลืออีก 600.00')
    await expect(sheet.locator('input[type="number"]')).toHaveValue('600.00')
    await expect(sheet.locator('.image-preview')).toHaveCount(0)

    await sheet.getByRole('button', { name: 'ยกเลิก' }).click()
    await expect(page.locator('.payment-record-slip img')).toHaveAttribute('src', /\/Payment\/e2e-slip-1\.jpg$/)
    await expect(page.getByText('รับชำระด้วย:')).toBeVisible()
    expect(field(t.posts[0], 'Payment')).toBe('6')
    t.api.assertNoLeak()
  })

  test('server บันทึกแล้วแต่ response หาย รับเต็มยอด -> ปิด sheet แจ้งสำเร็จ ไม่ยิงซ้ำ', async ({ page }) => {
    const t = await setup(page, ['lost'], { mobile: true })
    const sheet = page.locator('.payment-record-container')
    const dialog = page.locator('.swal2-popup')

    await page.getByRole('button', { name: 'บันทึกรับเงิน' }).click()
    await sheet.locator('.p-dropdown').click()
    await page.locator('.p-dropdown-item').filter({ hasText: 'เงินสด' }).click()
    await sheet.locator('input[type="number"]').fill('1000')
    await sheet.locator('button.btn-main').click()

    await expect(dialog).toContainText('บันทึกรับเงินเรียบร้อยแล้ว')
    await expect(sheet).toBeHidden()
    await dialog.getByRole('button', { name: 'ตกลง' }).click()
    await expect(dialog).toBeHidden()
    expect(t.posts).toHaveLength(1)
    t.api.assertNoLeak()
  })
})
