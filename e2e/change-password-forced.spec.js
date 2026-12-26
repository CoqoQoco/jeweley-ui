import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth, FAKE_USER } from './support/auth.js'

// บัญชีที่แอดมินรีเซ็ตรหัส: ถ้า flow นี้พัง ผู้ใช้จะเข้าระบบทำงานต่อไม่ได้
const NEW_PASSWORD = 'Kp7#mTw4Rx'

const setup = async (page) => {
  const state = { forced: true }
  const api = await installApiMocks(page, {
    'Landing/login': () => ({ token: 'temp-token', mustChangePassword: state.forced }),
    'User/Get': () => ({ ...FAKE_USER, mustChangePassword: state.forced }),
    'Permission/MyPermissions': ['dashboard', 'sale:view', 'mobile:dashboard'],
    'User/ChangeMyPassword': (request, { body }) => {
      if (body.currentPassword !== 'Temp#Pass42x') {
        return { status: 400, body: { statusCode: 400, message: 'รหัสผ่านเดิมไม่ถูกต้อง' } }
      }
      state.forced = false
      return { token: 'new-token' }
    }
  })
  return { api, state }
}

const fillForm = async (page, current) => {
  await page.locator('#change-password-current').fill(current)
  await page.locator('#change-password-new').fill(NEW_PASSWORD)
  await page.locator('#change-password-confirm').fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'บันทึกรหัสใหม่' }).click()
}

const loginAsForced = async (page) => {
  await page.goto('/login')
  await page.getByPlaceholder('ชื่อผู้ใช้งาน').fill('somsri99')
  await page.getByPlaceholder('รหัสผ่าน').fill('Temp#Pass42x')
  await page.getByRole('button', { name: 'เข้าสู่ระบบ' }).first().click()
}

const scenarios = [
  { name: 'desktop 1366', viewport: { width: 1366, height: 768 }, home: /\/dashboard$/ },
  { name: 'มือถือ', viewport: { width: 390, height: 844 }, home: /\/mobile\/dashboard$/ }
]

for (const { name, viewport, home } of scenarios) {
  test.describe(`บังคับเปลี่ยนรหัส (${name})`, () => {
    test.use({ viewport })

    test('บังคับหลัง login, refresh แล้วยังบังคับ, รหัสเดิมผิดไม่เด้งออก, สำเร็จแล้วไปต่อได้', async ({ page }) => {
      const { api } = await setup(page)

      await loginAsForced(page)
      await expect(page).toHaveURL(/\/change-password/)
      await expect(page.getByText('ตั้งรหัสผ่านใหม่')).toBeVisible()
      await expect(page.locator('.main-bar-container')).toHaveCount(0)

      await page.goto('/dashboard')
      await expect(page).toHaveURL(/\/change-password/)
      await page.reload()
      await expect(page.locator('#change-password-current')).toBeVisible()

      await fillForm(page, 'Wrong#Pass42x')
      await expect(page.getByRole('alert')).toHaveText('รหัสผ่านปัจจุบัน (รหัสชั่วคราว) ไม่ถูกต้อง')
      await expect(page.locator('#change-password-current')).toBeFocused()
      await expect(page.locator('.swal2-popup')).toHaveCount(0)
      await expect(page).toHaveURL(/\/change-password/)
      expect(await page.evaluate(() => localStorage.getItem('token-dk'))).toBe('Bearer temp-token')

      await fillForm(page, 'Temp#Pass42x')
      await expect(page.locator('.swal2-popup')).toContainText('เปลี่ยนรหัสผ่านสำเร็จ')
      await page.locator('.swal2-confirm').click()
      await expect(page).toHaveURL(home)
      expect(await page.evaluate(() => localStorage.getItem('token-dk'))).toBe('Bearer new-token')
      expect(await page.evaluate(() => localStorage.getItem('must-change-password-dk'))).toBeNull()

      api.assertNoLeak()
    })
  })
}

test('403 MUST_CHANGE_PASSWORD กลางการใช้งานพาไปหน้าเปลี่ยนรหัสโดยไม่มี popup', async ({ page }) => {
  const api = await installApiMocks(page, {
    'Announcement/Feed': {
      status: 403,
      body: { statusCode: 403, message: 'must change', code: 'MUST_CHANGE_PASSWORD' }
    },
    'User/Get': { ...FAKE_USER, mustChangePassword: true }
  })
  await seedAuth(page)
  await page.goto('/dashboard')

  await expect(page).toHaveURL(/\/change-password\?redirect=/)
  await expect(page.locator('#change-password-current')).toBeVisible()
  await expect(page.locator('.swal2-popup')).toHaveCount(0)
  api.assertNoLeak()
})

test.describe('เปิดหน้าบังคับแล้วถาม server ใหม่', () => {
  const openForced = async (page, userGet) => {
    const api = await installApiMocks(page, { 'User/Get': userGet })
    await seedAuth(page)
    await page.addInitScript(() => {
      // ตั้งครั้งเดียว ไม่ให้ flag กลับมาเองตอน navigate รอบถัดไป
      if (sessionStorage.getItem('seeded')) return
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem('must-change-password-dk', 'true')
    })
    await page.goto('/change-password?redirect=%2Fuser-account')
    return api
  }

  test('server ปลดแล้ว (false) ล้าง flag และไปปลายทางเดิม', async ({ page }) => {
    const api = await openForced(page, { ...FAKE_USER, mustChangePassword: false })

    await expect(page).toHaveURL(/\/user-account$/)
    expect(await page.evaluate(() => localStorage.getItem('must-change-password-dk'))).toBeNull()
    api.assertNoLeak()
  })

  for (const [name, userGet] of [
    ['server ยังตอบ true', { ...FAKE_USER, mustChangePassword: true }],
    ['User/Get ล้ม', { status: 500, body: { message: 'boom' } }]
  ]) {
    test(`${name} อยู่หน้าเดิม ไม่มี popup`, async ({ page }) => {
      const api = await openForced(page, userGet)

      await expect(page.locator('#change-password-current')).toBeVisible()
      await expect.poll(() => api.callsTo('User/Get').length).toBe(1)
      await page.waitForTimeout(500)
      expect(api.callsTo('User/Get')).toHaveLength(1)
      await expect(page).toHaveURL(/\/change-password/)
      await expect(page.locator('.swal2-popup')).toHaveCount(0)
      api.assertNoLeak()
    })
  }
})
