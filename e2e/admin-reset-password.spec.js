import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

const TEMP = 'Kp7#mTw4Rx'

const account = (canResetPassword) => ({
  id: 7,
  username: 'somsri99',
  firstName: 'สมศรี',
  lastName: 'ตัวอย่าง',
  isActive: true,
  isNew: false,
  roles: [],
  masterRoles: [],
  canResetPassword
})

const open = async (page, canResetPassword) => {
  const api = await installApiMocks(page, {
    'User/GetAccount': account(canResetPassword),
    'User/ForceResetPassword': { username: 'somsri99', temporaryPassword: TEMP }
  })
  await seedAuth(page, { permissions: ['dashboard', 'user:edit'] })
  await page.goto('/edit-accout/7')
  await expect(page.getByRole('heading', { name: /somsri99/ })).toBeVisible()
  return api
}

test.describe('แอดมินรีเซ็ตรหัสผ่าน', () => {
  test.use({ viewport: { width: 1366, height: 900 } })

  test('ไม่มีสิทธิ์รีเซ็ต ไม่มีปุ่ม', async ({ page }) => {
    const api = await open(page, false)
    await expect(page.getByRole('button', { name: 'รีเซ็ตรหัสผ่าน' })).toHaveCount(0)
    api.assertNoLeak()
  })

  test('ยืนยันแล้วเห็นรหัสชั่วคราวครั้งเดียว ปิดแล้วหาย', async ({ page }) => {
    const api = await open(page, true)

    await page.getByRole('button', { name: 'รีเซ็ตรหัสผ่าน' }).click()
    await expect(page.locator('.swal2-popup')).toContainText('การเชื่อม AI')
    expect(api.callsTo('User/ForceResetPassword')).toHaveLength(0)
    await page.locator('.swal2-confirm').click()

    await expect(page.getByText(TEMP)).toBeVisible()
    expect(api.callsTo('User/ForceResetPassword')[0].body).toEqual({ id: 7, username: 'somsri99' })

    await page.mouse.click(5, 5)
    await expect(page.getByText(TEMP)).toBeVisible()

    await page.getByRole('button', { name: 'ส่งแล้ว ปิดหน้าต่าง' }).click()
    await expect(page.getByText(TEMP)).toHaveCount(0)
    expect(await page.evaluate((t) => JSON.stringify(localStorage).includes(t), TEMP)).toBe(false)

    api.assertNoLeak()
  })

  const reveal = async (page) => {
    const api = await open(page, true)
    await page.getByRole('button', { name: 'รีเซ็ตรหัสผ่าน' }).click()
    await page.locator('.swal2-confirm').click()
    await expect(page.getByText(TEMP)).toBeVisible()
    return api
  }

  test('โฟกัสอยู่ในกล่อง กด Enter/Tab ไม่ยิงรีเซ็ตซ้ำ ปิดแล้วคืนโฟกัส', async ({ page }) => {
    const api = await reveal(page)
    const copy = page.getByRole('button', { name: 'คัดลอกรหัส' })
    const reset = page.getByRole('button', { name: 'รีเซ็ตรหัสผ่าน' })
    const inModal = () => page.evaluate(() => !!document.activeElement?.closest('.modal-container'))

    await expect(copy).toBeFocused()
    await expect(reset).toBeDisabled()
    await page.keyboard.press('Enter')
    for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
      await page.keyboard.press(key)
      expect(await inModal()).toBe(true)
    }
    await expect(page.locator('.swal2-popup')).toHaveCount(0)
    expect(api.callsTo('User/ForceResetPassword')).toHaveLength(1)

    await page.getByRole('button', { name: 'ส่งแล้ว ปิดหน้าต่าง' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText(TEMP)).toHaveCount(0)
    await expect(reset).toBeFocused()
    expect(api.callsTo('User/ForceResetPassword')).toHaveLength(1)
    api.assertNoLeak()
  })

  test('คัดลอกรหัสสำเร็จ รหัสเข้าคลิปบอร์ด', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const api = await reveal(page)

    await page.getByRole('button', { name: 'คัดลอกรหัส' }).click()

    await expect(page.getByRole('button', { name: 'คัดลอกแล้ว' })).toBeFocused()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEMP)
    api.assertNoLeak()
  })

  test('คัดลอกไม่ได้ บอกผู้ใช้และเลือกข้อความรหัสให้', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('denied')) },
        configurable: true
      })
      document.execCommand = () => false
    })
    const api = await reveal(page)

    await page.getByRole('button', { name: 'คัดลอกรหัส' }).click()

    await expect(page.getByRole('alert')).toContainText('คัดลอกอัตโนมัติไม่ได้')
    expect(await page.evaluate(() => window.getSelection().toString().trim())).toBe(TEMP)
    api.assertNoLeak()
  })
})
