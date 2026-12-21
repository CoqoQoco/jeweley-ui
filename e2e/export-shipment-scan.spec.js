import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// ใบส่งออก-งานแฟร์: ยิง/พิมพ์เลขที่ผลิตแล้ว Enter เพิ่ม-เอาออก — เลขเก่า/ใหม่ต้องได้ชิ้นเดียวกัน,
// ซ้ำต้องไม่เพิ่ม, และราคาที่แก้แล้วยังไม่บันทึกต้องไม่หายเมื่อยิงชิ้นถัดไป (ใช้ mock ทั้งหมด)

const RUNNING = 'EX2612002'

const STOCK = [
  { id: 101, stockNumber: 'DK20H001', stockNumberOrigin: 'AH21142', description: 'Ring A', qty: 1, tagPrice: 1000, unitPrice: 10, goldWeight: 1, stoneWeight: 0, diamondWeight: 0, netWeight: 1, parcelNo: 1 },
  { id: 102, stockNumber: 'DK20H002', stockNumberOrigin: 'AH21143', description: 'Ring B', qty: 1, tagPrice: 2000, unitPrice: 20, goldWeight: 1, stoneWeight: 0, diamondWeight: 0, netWeight: 1, parcelNo: 1 },
  { id: 103, stockNumber: 'DK20H003', stockNumberOrigin: 'AH21144', description: 'Ring C', qty: 1, tagPrice: 3000, unitPrice: 30, goldWeight: 1, stoneWeight: 0, diamondWeight: 0, netWeight: 1, parcelNo: 1 }
]

const norm = (v) => String(v || '').replace(/-/g, '').toUpperCase()

async function setup(page) {
  const doc = []
  const mocks = {
    [`ExportShipment/Get/${RUNNING}`]: () => ({
      running: RUNNING,
      documentNumber: 'EXP-002',
      customNumber: 'C-002',
      documentDate: '2026-12-01T00:00:00Z',
      consigneeName: 'Buyer',
      exchangeRate: 35,
      currency: 'USD',
      status: 1,
      statusName: 'Draft',
      items: []
    }),
    'ExportShipment/AddItems': (_req, { body }) => {
      const code = norm(body.stockNumbers[0])
      if (code === 'SOLD1') return { added: 0, skipped: 1, items: doc, notFound: [], notInStock: ['SOLD1'], duplicates: [], ambiguous: [] }
      if (code === 'AMB1') return { added: 0, skipped: 1, items: doc, notFound: [], notInStock: [], duplicates: [], ambiguous: ['AMB1'] }
      if (code === 'ERR500') return { status: 500, body: { message: 'boom' } }
      const piece = STOCK.find((s) => norm(s.stockNumber) === code || norm(s.stockNumberOrigin) === code)
      if (!piece) return { added: 0, skipped: 1, items: doc, notFound: [body.stockNumbers[0]], notInStock: [], duplicates: [], ambiguous: [] }
      if (doc.some((d) => d.id === piece.id)) return { added: 0, skipped: 1, items: doc, notFound: [], notInStock: [], duplicates: [body.stockNumbers[0]], ambiguous: [] }
      doc.push({ ...piece, itemNo: doc.length + 1 })
      return { added: 1, skipped: 0, items: doc, notFound: [], notInStock: [], duplicates: [], ambiguous: [] }
    },
    'ExportShipment/RemoveItems': (_req, { body }) => {
      for (const id of body.itemIds) {
        const i = doc.findIndex((d) => d.id === id)
        if (i >= 0) doc.splice(i, 1)
      }
      return { items: doc }
    }
  }
  const api = await installApiMocks(page, mocks)
  await seedAuth(page)
  await page.goto(`/sale/export-shipment/${RUNNING}`)
  const scan = page.locator('#export-shipment-scan-input')
  await expect(scan).toBeEnabled()
  return { api, scan }
}

const scanCode = async (scan, code) => {
  await scan.fill(code)
  await scan.press('Enter')
}

test('ยิงเลขเก่าแล้วเพิ่มแถว + ช่องล้าง', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'AH21142')

  await expect(page.getByText('เพิ่ม AH21142 แล้ว — แถวที่ 1 · Ring A')).toBeVisible()
  await expect(page.locator('tr', { hasText: 'DK20H001' })).toBeVisible()
  await expect(scan).toHaveValue('')
  expect(api.callsTo('ExportShipment/AddItems')[0].body).toMatchObject({ running: RUNNING, stockNumbers: ['AH21142'] })
  api.assertNoLeak()
})

test('ยิงเลขใหม่ (มีขีด) แล้วเพิ่มแถว', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'DK-20H-002')

  await expect(page.getByText('แถวที่ 1 · Ring B')).toBeVisible()
  await expect(page.locator('tr', { hasText: 'DK20H002' })).toBeVisible()
  api.assertNoLeak()
})

test('ยิงซ้ำ ไม่เพิ่มแถวและบอกแถวเดิม', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'AH21142')
  await expect(page.getByText('แถวที่ 1 · Ring A')).toBeVisible()
  await page.waitForTimeout(400)
  await scanCode(scan, 'DK20H001')

  await expect(page.getByText('DK20H001 อยู่ในเอกสารแล้ว (แถวที่ 1) — ไม่เพิ่มซ้ำ')).toBeVisible()
  await expect(page.locator('tr.row-highlight')).toHaveCount(1)
  await expect(page.locator('tbody tr', { hasText: 'DK20H' })).toHaveCount(1)
  api.assertNoLeak()
})

test('ไม่พบเลข แสดงข้อความและคงเลขไว้ในช่อง', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'ZZ99999')

  await expect(page.getByText('ไม่พบเลข ZZ99999 ในคลัง')).toBeVisible()
  await expect(scan).toHaveValue('ZZ99999')
  api.assertNoLeak()
})

test('โหมดเอาออก ยิงเลขแล้วแถวหาย', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'AH21142')
  await expect(page.getByText('แถวที่ 1 · Ring A')).toBeVisible()
  await scanCode(scan, 'AH21143')
  await expect(page.getByText('แถวที่ 2 · Ring B')).toBeVisible()

  await page.getByRole('tab', { name: '− เอาออก' }).click()
  await page.waitForTimeout(400)
  await scanCode(scan, 'AH21142')

  await expect(page.getByText('เอา AH21142 ออกแล้ว — เหลือ 1 รายการ')).toBeVisible()
  await expect(page.locator('tbody tr', { hasText: 'DK20H001' })).toHaveCount(0)
  expect(api.callsTo('ExportShipment/RemoveItems')[0].body).toMatchObject({ running: RUNNING, itemIds: [101] })
  api.assertNoLeak()
})

test('แก้ราคาแล้วยังไม่บันทึก ยิงชิ้นถัดไปราคาต้องไม่หาย', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'AH21142')
  const row = page.locator('tbody tr', { hasText: 'DK20H001' })
  await expect(row).toBeVisible()

  const price = row.locator('input[type="number"]').nth(1)
  await price.fill('555')

  await scanCode(scan, 'AH21143')
  await expect(page.getByText('แถวที่ 2 · Ring B')).toBeVisible()
  await expect(page.locator('tbody tr', { hasText: 'DK20H001' }).locator('input[type="number"]').nth(1)).toHaveValue('555')
  api.assertNoLeak()
})

test('ย้อนกลับหลังเพิ่ม แถวหาย', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'AH21142')
  await expect(page.getByText('แถวที่ 1 · Ring A')).toBeVisible()
  await page.getByRole('button', { name: 'ย้อนกลับ' }).click()

  await expect(page.getByText('ย้อนกลับแล้ว')).toBeVisible()
  await expect(page.locator('tbody tr', { hasText: 'DK20H001' })).toHaveCount(0)
  expect(api.callsTo('ExportShipment/RemoveItems')[0].body.itemIds).toEqual([101])
  api.assertNoLeak()
})

test('ไม่อยู่ในคลัง แสดงข้อความ', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'SOLD1')
  await expect(page.getByText('ไม่เพิ่ม — SOLD1 ไม่อยู่ในคลัง (ขายแล้ว / ส่งออกไปแล้ว)')).toBeVisible()
  api.assertNoLeak()
})

test('เลขเก่าซ้ำหลายชิ้น แสดงข้อความ', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'AMB1')
  await expect(page.getByText('ไม่เพิ่ม — เลขเก่า AMB1 มีหลายชิ้นในคลัง กรุณายิงเลขใหม่ (STOCK NO.)')).toBeVisible()
  api.assertNoLeak()
})

test('API 500 แสดงระบบขัดข้อง ไม่เด้ง swal และคงเลขในช่อง', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'ERR500')
  await expect(page.getByText('ระบบขัดข้อง เพิ่มไม่สำเร็จ — กด Enter เพื่อลองใหม่')).toBeVisible()
  await expect(page.locator('.swal2-popup')).toHaveCount(0)
  await expect(scan).toHaveValue('ERR500')
  api.assertNoLeak()
})

test('ย้อนกลับการเอาออก คืนราคาที่แก้ไว้และตำแหน่งเดิม', async ({ page }) => {
  const { api, scan } = await setup(page)
  await scanCode(scan, 'AH21142')
  await expect(page.getByText('แถวที่ 1 · Ring A')).toBeVisible()
  await scanCode(scan, 'AH21143')
  await expect(page.getByText('แถวที่ 2 · Ring B')).toBeVisible()
  await page.locator('tbody tr', { hasText: 'DK20H001' }).locator('input[type="number"]').nth(1).fill('555')

  await page.getByRole('tab', { name: '− เอาออก' }).click()
  await page.waitForTimeout(400)
  await scanCode(scan, 'AH21142')
  await expect(page.getByText('เอา AH21142 ออกแล้ว — เหลือ 1 รายการ')).toBeVisible()
  await page.getByRole('button', { name: 'ย้อนกลับ' }).click()

  const rows = page.locator('tbody tr')
  await expect(rows.first()).toContainText('DK20H001')
  await expect(rows.first().locator('input[type="number"]').nth(1)).toHaveValue('555')
  api.assertNoLeak()
})
