/* eslint-env node */
/**
 * ถ่ายรูปหน้าจอคู่มือ "ขั้นตอนการขาย" 15 ขั้น (17 รูป) -> src/assets/manuals/sale-flow/*.png
 *
 * วิธีรัน (ใน jeweley-ui):  node scripts/manual-shots/sale-flow.mjs
 *   ถ่ายบางรูป:              node scripts/manual-shots/sale-flow.mjs 09 10
 *
 * ความปลอดภัย: ข้อมูลเป็นของสมมติ และ mock ทั้งหมด (local API ต่อ DB production)
 *   - เปิด Vite ของตัวเองบนพอร์ตว่าง โดยชี้ API / printer / bridge ไปพอร์ตที่ไม่มีใครฟัง
 *   - Chromium ตั้ง proxy ตาย ให้ออกได้เฉพาะ dev server ของสคริปต์
 *   - request ที่ไม่มี mock = abort แล้วสคริปต์ล้ม
 */
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { installApiMocks } from '../../e2e/support/api-mocks.js'
import { seedAuth } from '../../e2e/support/auth.js'
import { ROLE_PERMISSIONS } from '../../src/services/permission/config.js'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const OUT = path.join(ROOT, 'src/assets/manuals/sale-flow')
const MAX_BYTES = 300 * 1024
const SCALE = 1.5
const ONLY = process.argv.slice(2)

// หน้าคู่มือ import รูปพวกนี้ ถ้าไฟล์ยังไม่มีหน้าจอจะโหลดไม่ขึ้น -> วางรูปเปล่าไว้ก่อน
const NAMES = [
  '01-create',
  '02-quotation',
  '03-currency',
  '04-customer',
  '05-product',
  '06-save-draft',
  '07-confirm-invoice',
  '08-select-items',
  '09-vat-total',
  '10-payment',
  '11a-create-invoice',
  '11b-open-invoice',
  '12a-record-payment',
  '12b-payment-form',
  '13-print',
  '14-paper-printer',
  '15-preview-print'
]
const MANUAL_VIEW = path.join(ROOT, 'src/views/sale/manual/sale-flow-manual-view.vue')
const BLANK_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
)

// ---------- ข้อมูลสมมติ ----------
const SO_NO = 'SO-SAMPLE-0001'
const INV_NO = 'INV-SAMPLE-0001'
const DATE = '2026-01-15T03:00:00Z'
const PRINTER = 'EPSON LQ-310'
const CUSTOMER = {
  customerCode: 'CUS-SAMPLE',
  customerName: 'คุณสมหญิง ใจดี',
  customerAddress: '99/9 ถนนตัวอย่าง เขตตัวอย่าง กรุงเทพฯ 10000',
  customerTel: '080-000-0000',
  customerEmail: 'sample@example.com'
}
const ITEM = {
  lineKey: 'L1',
  stockNumber: 'DK00A001',
  stockNumberOrigin: 'DK00A001',
  productNumber: 'R-SAMPLE-18K',
  productName: 'แหวนทอง 18K',
  description: 'แหวนทอง 18K',
  qty: 1,
  price: 25000,
  appraisalPrice: 25000,
  discountPercent: 0,
  isRemainProduct: true,
  materials: []
}
const saleOrder = (invoiced) => ({
  soNumber: SO_NO,
  createDate: DATE,
  statusName: 'Draft',
  ...CUSTOMER,
  currencyUnit: 'THB',
  currencyRate: 1,
  markup: 1,
  goldRate: 2000,
  vat: 0,
  data: JSON.stringify({ stockItems: [ITEM], copyItems: [] }),
  stockConfirm: invoiced
    ? [
        {
          id: 1,
          lineKey: 'L1',
          stockNumber: ITEM.stockNumber,
          isConfirm: true,
          isInvoice: true,
          isRemainProduct: true,
          invoice: INV_NO,
          invoiceItem: 1,
          priceOrigin: 25000,
          qty: 1,
          discount: 0
        }
      ]
    : []
})
const invoice = {
  invoiceNumber: INV_NO,
  soNumber: SO_NO,
  invoiceType: 'STOCK',
  statusName: 'Active',
  createDate: DATE,
  ...CUSTOMER,
  currencyUnit: 'THB',
  currencyRate: 1,
  specialDiscount: 0,
  specialAddition: 0,
  freightAndInsurance: 0,
  vat: 0,
  vatIncluded: true,
  deposit: 0,
  payment: 5,
  paymentName: 'เครดิต (Credit Term)',
  saleChannelCode: 'SHOP',
  saleChannelName: 'หน้าร้าน',
  payments: [],
  confirmedItems: []
}

// ---------- กรอบ + หมุดเลข ----------
async function annotate(page, targets) {
  const handles = []
  for (const t of targets) {
    const els = await Promise.all([t.at].flat().map((l) => l.elementHandle()))
    handles.push({ els, side: t.side || 'right' })
  }
  return page.evaluate((list) => {
    const BLUE = '#0b5ed7'
    const PAD = 4
    const D = 26
    const make = (r, css) => {
      const e = document.createElement('div')
      e.className = 'manual-mark'
      Object.assign(e.style, {
        position: 'fixed',
        left: `${r.x}px`,
        top: `${r.y}px`,
        width: `${r.w}px`,
        height: `${r.h}px`,
        boxSizing: 'border-box',
        pointerEvents: 'none',
        zIndex: '2147483647',
        ...css
      })
      document.body.appendChild(e)
    }
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

    const marks = list.map(({ els, side }) => {
      const all = els.map((el) => el.getBoundingClientRect())
      const left = Math.min(...all.map((r) => r.left))
      const top = Math.min(...all.map((r) => r.top))
      const box = {
        x: left - PAD,
        y: top - PAD,
        w: Math.max(...all.map((r) => r.right)) - left + PAD * 2,
        h: Math.max(...all.map((r) => r.bottom)) - top + PAD * 2
      }
      const right = box.x + box.w
      const pos = {
        top: { x: box.x + box.w / 2 - D / 2, y: box.y - D + 4 },
        right: { x: right - 4, y: box.y - D + 4 },
        left: { x: box.x - D + 4, y: box.y - D + 4 },
        'side-right': { x: right + 2, y: box.y + box.h / 2 - D / 2 },
        'side-left': { x: box.x - D - 2, y: box.y + box.h / 2 - D / 2 }
      }[side]
      return { box, badge: { ...pos, w: D, h: D } }
    })

    // หมุดห้ามทับกัน / ทับกรอบอื่น / ทับตัวหนังสือ
    const texts = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!node.textContent.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const r of range.getClientRects()) {
        // ข้ามข้อความที่ถูกบังอยู่ (หน้าหลัง modal/drawer)
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        if (top && (top === node.parentElement || node.parentElement.contains(top))) {
          texts.push({
            x: r.left + 1,
            y: r.top + 3,
            w: r.width - 2,
            h: r.height - 6,
            t: node.textContent.trim()
          })
        }
      }
    }
    const problems = []
    marks.forEach((m, i) => {
      marks.forEach((o, j) => {
        if (i !== j && (hit(m.badge, o.box) || (i < j && hit(m.badge, o.badge)))) {
          problems.push(`หมุด ${i + 1} ทับกรอบ/หมุด ${j + 1}`)
        }
      })
      texts
        .filter((t) => hit(m.badge, t))
        .forEach((t) => problems.push(`หมุด ${i + 1} ทับข้อความ "${t.t}"`))
    })

    marks.forEach((m, i) => {
      make(m.box, { border: `3px solid ${BLUE}`, borderRadius: '6px' })
      make(m.badge, {
        background: BLUE,
        color: '#fff',
        borderRadius: '50%',
        font: `bold 15px/${D}px sans-serif`,
        textAlign: 'center'
      })
      document.body.lastChild.textContent = String(i + 1)
    })

    return { rects: marks.flatMap((m) => [m.box, m.badge]), problems }
  }, handles)
}

/**
 * ครอปจากตำแหน่งจริง: รวมกรอบ/หมุด + context แล้วขยายให้ได้ขนาดขั้นต่ำ
 * align = ขยายออกทางไหน ('right' = เป้าชิดขวาของรูป)
 */
async function shoot(
  page,
  name,
  {
    targets,
    context = [],
    width = 820,
    height = 0,
    align = 'center',
    valign = 'center',
    margin = 16,
    hide = []
  }
) {
  for (const l of targets.flatMap((t) => t.at)) await l.waitFor()
  await page
    .locator('.vl-overlay, .swal2-container, .p-toast-message')
    .first()
    .waitFor({ state: 'detached' })
  await (context[0] || [targets[0].at].flat()[0]).evaluate((el) =>
    el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' })
  )
  await page.mouse.move(0, 0)
  await page.evaluate(() => {
    document.activeElement?.blur()
    return document.fonts.ready
  })
  await page.waitForTimeout(400)

  // ซ่อนข้อความบางจุดโดยคง layout เดิม (ส่วนที่คู่มือไม่ได้พูดถึง)
  for (const h of hide) await h.evaluate((el) => (el.style.visibility = 'hidden'))

  const { rects, problems } = await annotate(page, targets)
  if (problems.length) throw new Error(`${name}: ${problems.join(', ')}`)

  for (const c of context) {
    const b = await c.boundingBox()
    if (!b) throw new Error(`${name}: context ไม่แสดงบนจอ`)
    rects.push({ x: b.x, y: b.y, w: b.width, h: b.height })
  }

  const M = margin
  const view = page.viewportSize()
  const x1 = Math.min(...rects.map((r) => r.x)) - M
  const y1 = Math.min(...rects.map((r) => r.y)) - M
  const x2 = Math.max(...rects.map((r) => r.x + r.w)) + M
  const y2 = Math.max(...rects.map((r) => r.y + r.h)) + M
  const w = Math.min(Math.max(width, x2 - x1), view.width)
  const h = Math.min(Math.max(height, y2 - y1), view.height)
  const place = (lo, hi, size, max, mode) => {
    const start = mode === 'start' ? lo : mode === 'end' ? hi - size : (lo + hi - size) / 2
    return Math.max(0, Math.min(start, max - size))
  }
  const clip = {
    x: place(x1, x2, w, view.width, { left: 'start', right: 'end', center: 'center' }[align]),
    y: place(y1, y2, h, view.height, { top: 'start', bottom: 'end', center: 'center' }[valign]),
    width: w,
    height: h
  }

  const file = path.join(OUT, `${name}.png`)
  await page.screenshot({ path: file, clip, animations: 'disabled' })
  await page.evaluate(() => document.querySelectorAll('.manual-mark').forEach((e) => e.remove()))

  for (const h of hide) await h.evaluate((el) => (el.style.visibility = ''))

  const size = fs.statSync(file).size
  if (size > MAX_BYTES) throw new Error(`${name}: ไฟล์ใหญ่เกิน (${size} bytes)`)
  console.log(
    `${name}.png  ${Math.round(w)}x${Math.round(h)} css  ${Math.round(
      size / 1024
    )} KB  [${Math.round(process.uptime())}s]`
  )
}

// ---------- server ----------
const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer()
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => resolve(port))
    })
  })

async function main() {
  const [port, deadPort] = [await freePort(), await freePort()]
  const dead = `http://127.0.0.1:${deadPort}`
  Object.assign(process.env, {
    VITEST: 'true', // vite.config ข้าม plugin token sync — ห้ามส่ง token ปลอมไปทับของจริง
    VITE_JEWELRY_API_URL: `${dead}/`,
    VITE_PRINTER_API_URL: `${dead}/`,
    VITE_PRINT_BRIDGE_URL: dead
  })
  fs.mkdirSync(OUT, { recursive: true })
  const imported = fs.existsSync(MANUAL_VIEW)
    ? [...fs.readFileSync(MANUAL_VIEW, 'utf8').matchAll(/manuals\/sale-flow\/([\w-]+)\.png/g)]
    : []
  const placeholders = [...new Set([...NAMES, ...imported.map((m) => m[1])])]
    .map((n) => path.join(OUT, `${n}.png`))
    .filter((f) => !fs.existsSync(f))
  placeholders.forEach((f) => fs.writeFileSync(f, BLANK_PNG))

  const server = await createServer({
    root: ROOT,
    configFile: path.join(ROOT, 'vite.config.js'),
    cacheDir: path.join(os.tmpdir(), 'dk-manual-shots-vite'), // ไม่ชนกับ dev server ที่รันอยู่
    logLevel: 'error',
    css: { preprocessorOptions: { scss: { logger: { warn() {}, debug() {} } } } },
    server: { port, strictPort: true, host: '127.0.0.1', hmr: false }
  })
  await server.listen()
  const origin = `http://127.0.0.1:${port}`

  let browser
  try {
    // ใช้ flag ตรงๆ — option proxy ของ Playwright ต่อ <-loopback> ท้าย list ทำให้ bypass ไม่มีผล
    browser = await chromium.launch({
      args: [`--proxy-server=${dead}`, `--proxy-bypass-list=<-loopback>;127.0.0.1:${port}`]
    })
    const context = await browser.newContext({
      baseURL: origin,
      viewport: { width: 1366, height: 900 },
      deviceScaleFactor: SCALE,
      locale: 'th-TH',
      timezoneId: 'Asia/Bangkok',
      serviceWorkers: 'block'
    })
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    page.setDefaultNavigationTimeout(60000) // รอบแรก Vite ต้อง compile ทั้งหน้า

    // ตรวจซ้ำอีกชั้น: response ที่ mock ตอบจะไม่มี server address — มีได้เฉพาะ dev server ของเรา
    const leaks = []
    const seen = { dev: 0, mocked: 0 }
    const checks = []
    page.on('response', (res) => {
      checks.push(
        res.serverAddr().then(
          (addr) => {
            if (!addr) seen.mocked++
            else if (addr.port === port) seen.dev++
            else leaks.push(res.url())
          },
          () => {} // browser ถูกปิดเพราะสคริปต์ล้มก่อน — ตัว error จริงรายงานที่อื่น
        )
      )
    })
    page.on('websocket', (ws) => {
      if (new URL(ws.url()).port !== String(port)) leaks.push(ws.url())
    })
    const pageErrors = []
    page.on('pageerror', (e) => pageErrors.push(e.message))

    let invoiced = false
    let unsaved = false
    const permissions = ROLE_PERMISSIONS.Sale
    const api = await installApiMocks(
      page,
      {
        'Permission/MyPermissions': permissions,
        'User/List': { data: [], total: 0 },
        'SaleOrder/List': {
          data: [
            {
              soNumber: SO_NO,
              createDate: DATE,
              statusName: 'Draft',
              currencyUnit: 'THB',
              currencyRate: 1,
              ...CUSTOMER
            }
          ],
          total: 1
        },
        'SaleOrder/Get': () => ({ ...saleOrder(invoiced), ...(unsaved && { soNumber: '' }) }),
        'SaleOrderDeposit/List': { data: [], balance: 0 },
        'SaleChannel/Active': [{ code: 'SHOP', nameTh: 'หน้าร้าน' }],
        'SaleChannel/Current': { code: 'SHOP', nameTh: 'หน้าร้าน' },
        'StockProduct/Availability': [{ stockNumber: ITEM.stockNumber, qtyAvailable: 1 }],
        'StockConvert/List': { data: [], total: 0 },
        'StockConvert/PendingForSaleOrder': [],
        'StockBalance/List': { data: [], total: 0 },
        'StockBalance/ByStockNumbers': [],
        'Invoice/Get': invoice,
        'Invoice/Version/List': { data: [], total: 0 },
        'Invoice/PrintLog/List': { data: [], total: 0 },
        'MasterBank/List': { data: [], total: 0 },
        'PrintLayout/breakdown-terms': { layoutJson: null },
        'Master/MasterGold': [],
        'Master/MasterGem': [],
        'Master/MasterDiamondGrade': [],
        'PrintLayout/bill': { layoutJson: null },
        'PrintLayout/vat': { layoutJson: null },
        'PrintLayout/vat-v2': { layoutJson: null },
        printers: [PRINTER],
        health: { status: 'ok' },
        config: {},
        'printers/status': {}
      },
      { devOrigin: origin }
    )

    await seedAuth(page, {
      permissions,
      user: {
        id: 1,
        username: 'sale.sample',
        firstName: 'พนักงาน',
        lastName: 'ตัวอย่าง',
        role: [{ id: 6, name: 'Sale', level: 1 }]
      }
    })
    await page.addInitScript((printer) => {
      localStorage.setItem('print-bridge-printer-vat', printer)
    }, PRINTER)

    const btn = (name, scope = page) => scope.getByRole('button', { name })
    const card = (title) =>
      page
        .locator('.card-container')
        .filter({ has: page.locator('.card-header', { hasText: title }) })
    // โหลดหน้าใหม่เฉพาะตอนสถานะเปลี่ยน (dev server + route ไม่มี cache โหลดครั้งละหลายวินาที)
    let loaded = ''
    const open = async (url) => {
      const state = `${url}|${invoiced}|${unsaved}`
      if (state === loaded) return
      await page.goto(url)
      await page.waitForLoadState('networkidle')
      loaded = state
    }
    const openSo = () => open(`/sale-order?soNumber=${SO_NO}`)
    // แถวปุ่มท้ายใบสั่งขาย: ครอปตามขอบปุ่มจริง จะได้ไม่มีคำถูกตัดครึ่ง
    const exportRow = () => [btn('Export Excel'), btn('พิมพ์ฉบับภายใน')]

    const run = async (name, fn) => {
      if (ONLY.length && !ONLY.some((n) => name.startsWith(n))) return
      try {
        await fn(name)
        api.assertNoLeak()
      } catch (e) {
        api.assertNoLeak() // สาเหตุจาก request ที่ไม่ได้ mock ให้รายงานก่อน
        throw e
      }
    }

    await run('01-create', async (name) => {
      await open('/sale-order-list')
      await shoot(page, name, {
        targets: [{ at: page.getByTitle('สร้างใบสั่งขาย'), side: 'left' }],
        // ครอปเริ่มที่ขอบช่อง "เลข Product" ให้ตัวหนังสืออ่านง่าย
        context: [page.getByPlaceholder('เลข Product')],
        width: 1,
        margin: 8
      })
    })

    await run('02-quotation', async (name) => {
      await open('/sale-order')
      await shoot(page, name, {
        targets: [{ at: btn('ค้นหาใบเสนอราคา'), side: 'left' }],
        context: [btn('ค้นหาใบเสนอราคา'), page.getByText('วันที่คาดหวังส่งมอบ').locator('..')],
        width: 560,
        align: 'right',
        margin: 8
      })
    })

    await run('03-currency', async (name) => {
      await openSo()
      const group = page.locator('.currency-group')
      await shoot(page, name, {
        targets: [
          { at: group.locator('.cg-currency input'), side: 'side-left' },
          { at: group.locator('input[type="number"]').first(), side: 'side-right' }
        ],
        context: [group, card('ข้อมูลใบสั่งขาย').locator('.card-header h6')],
        width: 620,
        align: 'left'
      })
    })

    await run('04-customer', async (name) => {
      await openSo()
      const box = card('ข้อมูลลูกค้า')
      await shoot(page, name, {
        targets: [
          { at: btn('ค้นหา', box), side: 'left' },
          { at: btn('เพิ่ม', box), side: 'top' }
        ],
        context: [
          box.locator('.card-header h6'),
          box.getByText(CUSTOMER.customerName),
          box.getByText(CUSTOMER.customerAddress)
        ],
        width: 820,
        align: 'left'
      })
    })

    await run('05-product', async (name) => {
      // ช่องค้นหาเรียงยาวเต็มจอ — บีบ viewport ให้ครอปแล้วตัวหนังสือยังอ่านออก
      await page.setViewportSize({ width: 880, height: 900 })
      await openSo()
      const box = card('ค้นหาเพิ่มสินค้า')
      const input = box.getByPlaceholder('EX: DK-2502-00X')
      await input.fill(ITEM.stockNumber)
      await shoot(page, name, {
        targets: [
          {
            at: [0, 1, 2].map((n) => box.locator('.form-col-sm-container > div').nth(n)),
            side: 'side-left'
          },
          { at: btn('ค้นหา', box), side: 'top' }
        ],
        context: [box.locator('.card-header h6'), box.getByPlaceholder('EX: R08X50XXXL')],
        width: 820,
        align: 'left'
      })
      await page.setViewportSize({ width: 1366, height: 900 })
    })

    await run('06-save-draft', async (name) => {
      // ใบที่ยังไม่บันทึกไม่มีเลขที่ จึงยังไม่มีส่วนมัดจำคั่นกลาง
      unsaved = true
      await openSo()
      const save = btn('บันทึกร่าง')
      await shoot(page, name, {
        targets: [{ at: save }],
        context: [save, ...exportRow(), btn('ยืนยันสินค้า')],
        width: 1,
        margin: 4
      })
      unsaved = false
    })

    await run('07-confirm-invoice', async (name) => {
      await openSo()
      const confirm = btn('ยืนยัน + ออกใบแจ้งหนี้')
      if (await confirm.isDisabled()) throw new Error('ปุ่มยืนยัน + ออกใบแจ้งหนี้ ยังกดไม่ได้')
      await shoot(page, name, {
        targets: [{ at: confirm }],
        context: exportRow(),
        width: 1,
        margin: 4
      })
    })

    const openConfirmModal = async () => {
      const modal = page
        .locator('.modal-content, [class*="modal"]')
        .filter({ hasText: 'ยืนยันสินค้า + สร้าง Invoice' })
        .last()
      if (await modal.isVisible()) return modal
      await openSo()
      await btn('ยืนยัน + ออกใบแจ้งหนี้').click()
      await modal.waitFor()
      await page.waitForLoadState('networkidle')
      await modal.getByText(/เลือกทั้งหมด/).click()
      return modal
    }

    await run('08-select-items', async (name) => {
      const modal = await openConfirmModal()
      const all = modal.locator('label').filter({ hasText: 'เลือกทั้งหมด' })
      if (!(await all.locator('input').isChecked())) throw new Error('ยังไม่ได้ติ๊กเลือกทั้งหมด')
      const row = modal.locator('tbody tr').filter({ hasText: ITEM.stockNumber })
      await shoot(page, name, {
        targets: [{ at: all, side: 'side-left' }],
        context: [all, row.getByText(ITEM.productNumber)],
        width: 820,
        align: 'left'
      })
    })

    await run('09-vat-total', async (name) => {
      const modal = await openConfirmModal()
      const vat = modal.locator('input[max="100"]')
      const total = modal
        .locator('tfoot tr')
        .filter({ hasText: 'ยอดรวม Invoice' })
        .locator('h6')
        .last()
      await total.evaluate((el) =>
        el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'end' })
      )
      await shoot(page, name, {
        targets: [
          { at: vat, side: 'right' },
          { at: total, side: 'right' }
        ],
        context: [
          modal
            .locator('tfoot tr')
            .filter({ hasText: 'ยอดรวมก่อน VAT' })
            .locator('span.font-weight-bold')
            .last()
        ],
        width: 820,
        height: 260,
        align: 'right'
      })
    })

    await run('10-payment', async (name) => {
      const modal = await openConfirmModal()
      const group = (label) =>
        modal.locator('.form-group').filter({ has: page.locator('label', { hasText: label }) })
      const method = group('วิธีการชำระเงิน').locator('.p-dropdown')
      await method.click()
      await page.getByRole('option', { name: 'เงินสด (Cash)' }).click()
      await page.locator('.p-dropdown-panel').waitFor({ state: 'detached' })
      await shoot(page, name, {
        targets: [{ at: method, side: 'top' }, { at: group('จุดขาย').locator('.p-dropdown') }],
        context: [group('วิธีการชำระเงิน').locator('label'), group('จุดขาย')],
        // ช่องหักมัดจำ ("ให้ปิดหน้าต่างนี้...") ไม่เกี่ยวกับขั้นนี้ และอยู่คั่นระหว่างสองช่องจึงครอปหลบไม่ได้
        hide: [group('หักมัดจำ')],
        width: 1, // กว้างเท่าสองคอลัมน์แรกพอดี
        height: 320,
        valign: 'bottom', // ขยายขึ้นบนให้เห็นหัวข้อส่วนการชำระเงิน
        align: 'left'
      })
    })

    await run('11a-create-invoice', async (name) => {
      const modal = await openConfirmModal()
      const create = modal.getByRole('button', { name: /ยืนยัน \+ สร้าง Invoice/ })
      if (await create.isDisabled()) throw new Error('ปุ่มยืนยัน + สร้าง Invoice ยังกดไม่ได้')
      await shoot(page, name, {
        targets: [{ at: create, side: 'top' }],
        context: [
          modal.locator('.btn-submit-container input'),
          modal.locator('.btn-submit-container').getByRole('button', { name: 'ยกเลิก' })
        ],
        width: 1,
        align: 'right'
      })
    })

    await run('11b-open-invoice', async (name) => {
      invoiced = true
      await openSo()
      const link = page.locator('a.invoice-link', { hasText: INV_NO })
      await link.evaluate((el) =>
        el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' })
      )
      await shoot(page, name, {
        targets: [{ at: link }],
        context: [page.getByRole('columnheader', { name: 'รหัสสินค้า' }).first()],
        width: 820,
        height: 280
      })
      invoiced = false
    })

    const openInvoice = () => open(`/invoice-detail?invoiceNumber=${INV_NO}`)
    const openPrintPanel = async () => {
      const drawer = page.locator('.invoice-confirm-print-container')
      if (await drawer.isVisible()) return drawer
      invoiced = true
      await openInvoice()
      await btn('พิมพ์ใบแจ้งหนี้').first().click()
      await drawer.waitFor()
      await page.waitForLoadState('networkidle')
      return drawer
    }

    await run('12a-record-payment', async (name) => {
      invoiced = true
      await openInvoice()
      const record = btn('บันทึกการเก็บเงิน')
      const status = page.locator('.status-badge--unpaid')
      await status.waitFor()
      await shoot(page, name, {
        targets: [{ at: record, side: 'top' }],
        context: [status, page.locator('.payment-method-line')],
        width: 1, // ไม่ให้ติดกล่องยอดเงินครึ่งๆ ทางขวา
        margin: 8,
        height: 260,
        align: 'left'
      })
    })

    await run('12b-payment-form', async (name) => {
      // จอสูง ให้ฟอร์มตั้งแต่ช่องวันที่ถึงปุ่มบันทึกอยู่ในรูปเดียว
      await page.setViewportSize({ width: 1366, height: 1700 })
      invoiced = true
      await openInvoice()
      await btn('บันทึกการเก็บเงิน').click()
      const form = page.locator('.payment-record-container')
      await form.waitFor()
      const group = (label) =>
        form.locator('.form-group').filter({ has: page.locator('label', { hasText: label }) })
      const method = group('วิธีการชำระเงิน').locator('.p-dropdown')
      await method.click()
      await page.getByRole('option', { name: /เงินสด/ }).click()
      await page.locator('.p-dropdown-panel').waitFor({ state: 'detached' })
      await shoot(page, name, {
        targets: [
          { at: group('วันที่จ่ายเงิน').locator('.p-calendar'), side: 'side-left' },
          { at: group('ยอดเงิน').locator('.amount-input-group'), side: 'side-left' },
          { at: method, side: 'side-left' },
          { at: btn('บันทึก', form), side: 'side-left' }
        ],
        context: [form],
        width: 1,
        margin: 4
      })
      loaded = '' // มีหน้าต่างค้าง — รูปถัดไปต้องโหลดใหม่
      await page.setViewportSize({ width: 1366, height: 900 })
    })

    await run('13-print', async (name) => {
      invoiced = true
      await openInvoice()
      const print = btn('พิมพ์ใบแจ้งหนี้').first()
      await shoot(page, name, {
        targets: [{ at: print, side: 'left' }],
        context: [print.locator('..')], // แถวปุ่มบนหัวหน้า
        width: 1,
        height: 130,
        margin: 8
      })
    })

    await run('14-paper-printer', async (name) => {
      const drawer = await openPrintPanel()
      const paper = drawer
        .locator('.form-group')
        .filter({ has: page.locator('label', { hasText: 'ขนาดกระดาษ' }) })
      const printer = drawer.locator('.printer-ac')
      await shoot(page, name, {
        targets: [
          { at: paper, side: 'left' },
          { at: printer, side: 'left' }
        ],
        context: [drawer.locator('.form-group').filter({ has: page.locator('.printer-ac') })],
        width: 520
      })
    })

    await run('15-preview-print', async (name) => {
      // จอสูง ให้เนื้อหาในแผงแสดงครบ หมุดจะได้ไม่ทับตัวหนังสือเหนือแถบปุ่ม
      await page.setViewportSize({ width: 1366, height: 1600 })
      await openPrintPanel()
      await shoot(page, name, {
        targets: [
          { at: btn('ดูตัวอย่าง'), side: 'top' },
          { at: btn('พิมพ์เอกสาร'), side: 'top' }
        ],
        context: [btn('ยกเลิก').last()],
        width: 520,
        height: 130,
        valign: 'bottom'
      })
      await page.setViewportSize({ width: 1366, height: 900 })
    })

    await Promise.all(checks)
    api.assertNoLeak()
    if (leaks.length) throw new Error(`request ออกนอก dev server: ${leaks.join(', ')}`)
    console.log(
      `network: dev server ${seen.dev}, mock ${seen.mocked} (API ${api.calls.length}), หลุด 0`
    )
    if (pageErrors.length) console.log(`page errors:\n  ${[...new Set(pageErrors)].join('\n  ')}`)
  } finally {
    await browser?.close()
    await server.close()
    // ลบรูปเปล่าที่ยังไม่ถูกถ่ายทับ ไม่ให้หลุดไปอยู่ในคู่มือ
    placeholders.filter((f) => fs.readFileSync(f).equals(BLANK_PNG)).forEach((f) => fs.rmSync(f))
  }
}

main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
