import { Buffer } from 'node:buffer'
import { crc32, deflateSync } from 'node:zlib'
import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth, DEFAULT_PERMISSIONS } from './support/auth.js'

const REPORT = [
  '---',
  'commit: ui a1b2c3d',
  '---',
  '> [!warning] รีเฟรชหน้า 1 ครั้ง',
  '',
  '## ผมวิเคราะห์',
  '',
  'ต่อเนื่องจาก TK202611200096',
  '',
  '[bad](javascript:window.__xss=1) <img src=x onerror="window.__xss=1"> <script>window.__xss=1</script>',
  '',
  '![[หน้าค้นหาสินค้า]]',
  '',
  '![[ไม่มีเอกสารนี้]]',
  '',
  '| ไฟล์ | การเปลี่ยน | หมายเหตุ | ผลตรวจ |',
  '|---|---|---|---|',
  '| src/views/ticket/manage/components/very-long-component-name-for-overflow-check.vue | implementation | responsibility | passed |'
].join('\n')

const TICKET = {
  id: 99,
  ticketNo: 'TK202612180099',
  type: 2,
  topicName: 'คลังสินค้า',
  title: 'ขอตัวกรองคลัง',
  description: 'รายละเอียด',
  statusId: 3,
  devAnalysis: REPORT,
  createBy: 'tester',
  createDate: '2026-12-18T03:00:00Z',
  updateDate: '2026-12-19T03:00:00Z',
  imageUrls: [],
  comments: [
    { id: 1, type: 'analysis', authorRole: 'dev', message: 'คุยกับร้านแล้ว', createBy: 'dev', createDate: '2026-12-18T07:00:00Z' }
  ],
  logs: [
    { id: 2, action: 'dev', oldValue: 'รายงานฉบับก่อน', createBy: 'dev', createDate: '2026-12-19T07:00:00Z' },
    { id: 3, action: 'dev', createBy: 'dev', createDate: '2026-12-19T06:00:00Z' }
  ]
}

// PNG จริง สีเดียว ขนาดเท่าภาพหน้าจอ
function pngOf(width, height) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const size = Buffer.alloc(4)
    size.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([size, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8)
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, 0xc0)])
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(Array(height).fill(row)))),
    chunk('IEND', Buffer.alloc(0))
  ])
}

const doc = (id, kind, title, version) => ({
  id,
  kind,
  title,
  version,
  contentType: kind === 'screenshot' ? 'image/png' : 'text/html',
  createDate: '2026-12-19T03:00:00Z'
})

const DOCS = [
  doc(3, 'mock', 'หน้าค้นหาสินค้า', 2),
  doc(2, 'screenshot', 'หน้าค้นหาสินค้า', 3),
  doc(1, 'mock', 'หน้าค้นหาสินค้า', 1)
]

const baseMocks = {
  'Ticket/SearchTicket': { data: [TICKET], total: 1 },
  'Ticket/MarkAsRead': 'success'
}

const permissions = [...DEFAULT_PERMISSIONS, 'ticket:manage']

test('รายงาน markdown, เอกสารแนบ และประวัติ ในหน้าใบ', async ({ page }) => {
  const api = await installApiMocks(page, {
    ...baseMocks,
    'Ticket/Docs': DOCS,
    'Ticket/Backlinks': [{ id: 98, ticketNo: 'TK202612200098', title: 'จำค่าคลัง', statusId: 1 }],
    'Ticket/Summary': [{ id: 96, ticketNo: 'TK202611200096', title: 'ปรับกล่องค้นหา', statusId: 4 }],
    'Ticket/DocViewLink': (request, { body }) => ({ url: `http://localhost:2001/Ticket/DocView/${body.docId}` }),
    'Ticket/DocApprove': 'success'
  })
  // DocView คืนตัวไฟล์ (text/html) ไม่ใช่ JSON — route ที่ลงทีหลังชนะ catch-all ของ mock
  await page.route('**/Ticket/DocView/*', (route) => {
    const id = route.request().url().split('/').pop()
    return id === '2'
      ? route.fulfill({ contentType: 'image/png', body: pngOf(1366, 768) })
      : route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><h1>doc ${id}</h1>` })
  })
  await seedAuth(page, { permissions })
  await page.goto('/ticket-manage/99')

  const report = page.locator('.ticket-tabs .markdown-view')
  await expect(report.locator('h2')).toHaveText('ผมวิเคราะห์')
  await expect(report.locator('.markdown-view__callout')).toContainText('รีเฟรชหน้า')
  await expect(report.locator('.markdown-view__prop')).toHaveText('commit: ui a1b2c3d')
  await expect(report.locator('img, script')).toHaveCount(0)
  await expect(report.locator('a[href^="javascript"]')).toHaveCount(0)
  expect(await page.evaluate(() => window.__xss)).toBeUndefined()

  await page.screenshot({ path: test.info().outputPath('report-tab.png'), fullPage: true })

  const fontOf = (locator) => locator.evaluate((el) => getComputedStyle(el).fontFamily)
  expect(await fontOf(report.locator('h2'))).toBe(await fontOf(page.locator('.detail-value').first()))

  await expect(report).toContainText('เอกสารแนบ: ไม่มีเอกสารนี้')
  await expect(report.locator('td').first()).toHaveCSS('overflow-wrap', 'normal')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)

  const link = report.locator('a.ticket-link')
  await expect(link).toHaveAttribute('href', '/ticket-manage/96')
  await link.hover()
  await expect(page.locator('.markdown-view__summary')).toContainText('ปรับกล่องค้นหา')
  await expect(page.locator('.markdown-view__summary .deploy-badge.deploy-none')).toBeVisible()
  await expect(page.locator('.backlinks-panel')).toContainText('TK202612200098')

  await report.locator('.doc-card').click()
  await expect(page.locator('.doc-grid .doc-card.is-selected')).toBeFocused()
  const viewer = page.locator('.doc-viewer')
  const frame = viewer.locator('.doc-viewer__stage iframe')
  await expect(frame).toHaveAttribute('src', /DocView\/3$/)
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-popups')

  await viewer.getByRole('tab', { name: 'v1' }).click()
  await expect(frame).toHaveAttribute('src', /DocView\/1$/)
  await viewer.getByRole('tab', { name: 'v2' }).click()
  await expect(page.frameLocator('.doc-viewer__stage iframe').locator('h1')).toHaveText('doc 3')
  await viewer.locator('.doc-viewer__reload').click()
  await expect(page.frameLocator('.doc-viewer__stage iframe').locator('h1')).toHaveText('doc 3')

  await expect(page.locator('.doc-grid .doc-card')).toHaveCount(2)
  await page.screenshot({ path: test.info().outputPath('docs-tab.png'), fullPage: true })

  await viewer.locator('.doc-viewer__compare').click()
  const compare = page.locator('.doc-viewer__stage.is-compare')
  await expect(compare.locator('iframe')).toHaveCount(1)
  const image = compare.locator('img.doc-viewer__image')
  await expect.poll(() => image.evaluate((el) => (el.complete ? el.naturalWidth : 0))).toBe(1366)
  expect(await image.evaluate((el) => el.offsetWidth <= el.parentElement.clientWidth)).toBe(true)
  await expect(compare.locator('.doc-viewer__pane-label').nth(1)).toHaveText('จอจริง · หน้าค้นหาสินค้า · v3 · 19/12/2026')
  await page.waitForTimeout(500)
  await page.screenshot({ path: test.info().outputPath('compare.png') })
  await page.locator('.base-modal__operation').getByRole('button', { name: 'ปิด' }).click()

  await viewer.locator('.doc-viewer__approve').click()
  await page.locator('.swal2-confirm').click()
  await expect.poll(() => api.callsTo('Ticket/DocApprove').length).toBe(1)
  await expect(page.locator('.swal2-popup')).toContainText('อนุมัติ mock สำเร็จ')
  await page.locator('.swal2-confirm').click()
  await expect(page.locator('.swal2-popup')).toHaveCount(0)

  await page.getByRole('tab', { name: /ประวัติ/ }).click()
  await page.locator('.old-report-toggle').click()
  await expect(page.locator('.ticket-tabs .description-box')).toContainText('รายงานฉบับก่อน')
  await page.screenshot({ path: test.info().outputPath('history-tab.png'), fullPage: true })

  api.assertNoLeak()
})

test('API เอกสารยังไม่ deploy (404) หน้าใบยังใช้ได้', async ({ page }) => {
  const notFound = { status: 404, body: {} }
  const api = await installApiMocks(page, {
    ...baseMocks,
    'Ticket/Docs': notFound,
    'Ticket/Backlinks': notFound,
    'Ticket/Summary': notFound
  })
  await seedAuth(page, { permissions })
  await page.goto('/ticket-manage/99')

  await expect(page.locator('.ticket-tabs .markdown-view h2')).toHaveText('ผมวิเคราะห์')
  await expect(page.locator('.swal2-popup')).toHaveCount(0)
  await expect(page.locator('.backlinks-panel')).toHaveCount(0)
  await page.getByRole('tab', { name: /เอกสารแนบ/ }).click()
  await expect(page.locator('.docs-unavailable')).toContainText('โหลดเอกสารแนบไม่ได้')

  api.assertNoLeak()
})

test('แนบไฟล์ล้มเหลว (500 ไม่มี message / 400 มี message) แจ้งผู้ใช้และลองใหม่ได้', async ({ page }) => {
  const responses = [
    { status: 500, body: {} },
    { status: 400, body: { message: 'ชนิดไฟล์ไม่ตรงกับเนื้อหา' } },
    { id: 10, version: 1 }
  ]
  const api = await installApiMocks(page, {
    ...baseMocks,
    'Ticket/Docs': [],
    'Ticket/Backlinks': [],
    'Ticket/Summary': [],
    'Ticket/DocUpload': () => responses.shift()
  })
  await seedAuth(page, { permissions })
  await page.goto('/ticket-manage/99')
  await page.getByRole('tab', { name: /เอกสารแนบ/ }).click()

  const name = page.locator('.upload-row input[maxlength="200"]')
  const attach = async () => {
    const chooser = page.waitForEvent('filechooser')
    await page.locator('.upload-btn').click()
    await (await chooser).setFiles({ name: 'mock.html', mimeType: 'text/html', buffer: Buffer.from('<!doctype html>') })
  }
  await name.fill('หน้าใหม่')

  for (const message of ['ERROR : 500', 'ชนิดไฟล์ไม่ตรงกับเนื้อหา']) {
    await attach()
    await expect(page.locator('.swal2-popup')).toContainText(message)
    await page.locator('.swal2-confirm').click()
    await expect(page.locator('.swal2-popup')).toHaveCount(0)
    await expect(name).toHaveValue('หน้าใหม่')
  }

  await attach()
  await expect(name).toHaveValue('')
  expect(api.callsTo('Ticket/DocUpload')).toHaveLength(3)
  api.assertNoLeak()
})
