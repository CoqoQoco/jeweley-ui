import { test, expect } from '@playwright/test'
import { installApiMocks } from './support/api-mocks.js'
import { seedAuth } from './support/auth.js'

// รับสินค้างานผลิต (ทอง): ชื่อ/วัตถุดิบ/ใบงาน/ล็อตขัดกันต้องเตือนก่อนเข้าคลัง
// ถ้าพัง สต็อกจะถูกบันทึกสีหรือ % ทองผิดโดยไม่มีใครรู้

const gold = (code) => [{ type: 'Gold', typeCode: code, qty: 1, qtyWeight: 2 }]

const planStock = (no, extra = {}) => ({
  stockReceiptNumber: `R${no}`,
  stockNumber: '',
  isReceipt: false,
  productNumber: `RG-100-${no}`,
  productNameTH: 'แหวนเพชร',
  productNameEN: 'RING DIAMOND WG 18K',
  moldDesign: 'M1',
  location: 'MAIN',
  qty: 1,
  price: 100,
  materials: gold('WG'),
  ...extra
})

async function openPlan(page, { stocks, lots = [], extra = {} }) {
  const api = await installApiMocks(page, {
    'Master/MasterGold': [
      { code: 'WG', nameEn: 'White Gold', nameTh: 'ทองขาว', description: 'WG: ทองขาว' },
      { code: 'YG', nameEn: 'Yellow Gold', nameTh: 'ทองเหลือง', description: 'YG: ทองเหลือง' }
    ],
    'Master/MasterGoldSize': [],
    'Master/MasterGem': [],
    'Master/MasterProductType': [],
    'Master/MasterDiamondGrade': [],
    'StockProductImage/SuggestByProduct': [],
    'StockLocation/List': { data: [{ code: 'MAIN', nameTh: 'หลัก', isActive: true }] },
    'ReceiptProduction/GetPlan': {
      gold: 'White Gold',
      goldSize: '18K',
      qtyRunning: 0,
      wo: 'WO1',
      woNumber: 1,
      receiptNumber: 'RC1',
      productName: 'Ring',
      mold: 'M1',
      breakDown: [],
      gems: [],
      stocks
    },
    'ReceiptLot/Search': lots,
    'ReceiptLot/SkuGold': [],
    'StockProduct/PriceCheck': [],
    'ReceiptProduction/Confirm': { stocks: [] },
    ...extra
  })
  await seedAuth(page, {
    permissions: ['dashboard', 'stock-product-gr:create', 'stock-product-gr:view']
  })
  await page.goto('/goods-receipt-production/PLAN1')
  await expect(page.locator('tbody .p-checkbox').first()).toBeVisible()
  return api
}

async function selectRows(page, count) {
  for (let i = 0; i < count; i++) await page.locator('tbody .p-checkbox').nth(i).click()
}

const save = (page) => page.getByRole('button', { name: 'บันทึกเข้าคลัง' }).click()

test.describe('เตือนสีทอง/% ทองไม่ตรงกันก่อนรับสินค้า', () => {
  test('เตือนใต้ชื่อสินค้า, กลับไปแก้ไม่ยิงบันทึก, รับต่อยิงบันทึก', async ({ page }) => {
    const api = await openPlan(page, {
      stocks: [
        planStock(1),
        planStock(2, { productNameEN: 'RING DIAMOND YG 18K', materials: gold('YG') }),
        planStock(3, { productNameEN: 'RING DIAMOND WG 9K' }),
        planStock(4, { materials: [] })
      ]
    })

    await expect(page.locator('.gold-note.is-warning')).toHaveCount(2)
    await expect(page.getByText('ชื่อสินค้าเป็น 9K แต่ใบงานเป็น 18K')).toBeVisible()
    await expect(page.getByText('ยังไม่ได้เลือกรหัสทองในวัตถุดิบ')).toBeVisible()
    await expect(page.getByText('จะบันทึกเป็นทองเหลืองตามวัตถุดิบ (ใบงานเป็นทองขาว)')).toBeVisible()

    await selectRows(page, 4)
    await save(page)
    const dialog = page.locator('.modal-container').filter({ hasText: 'ข้อมูลทองไม่ตรงกัน' })
    await expect(dialog).toContainText('ตรวจ 2 รายการก่อนรับเข้าคลัง')
    await expect(dialog).toContainText('R3 · RG-100-3')
    await expect(dialog.getByRole('button', { name: 'กลับไปแก้' })).toBeFocused()
    await expect(dialog).toContainText('ถ้ารับเลย จะบันทึกเป็น 18K ตามใบงาน')
    await expect(dialog).toContainText('ถ้ารับเลย จะบันทึกเป็นทองขาวตามใบงาน')

    await dialog.getByRole('button', { name: 'กลับไปแก้' }).click()
    await expect(dialog).toBeHidden()
    expect(api.callsTo('StockProduct/PriceCheck')).toHaveLength(0)
    expect(api.callsTo('ReceiptProduction/Confirm')).toHaveLength(0)

    await save(page)
    await dialog.getByRole('button', { name: 'ข้อมูลถูกต้อง รับต่อ' }).click()
    await page.getByRole('button', { name: 'ยืนยัน', exact: true }).click()
    await expect.poll(() => api.callsTo('ReceiptProduction/Confirm').length).toBe(1)
    const body = api.callsTo('ReceiptProduction/Confirm')[0].body
    expect(body.Stocks.map((s) => s.stockReceiptNumber)).toEqual(['R1', 'R2', 'R3', 'R4'])
    expect(body.Stocks[2].productNameEN).toBe('RING DIAMOND WG 9K')
    expect(body).not.toHaveProperty('productionType')
    expect(api.callsTo('StockProduct/PriceCheck')).toHaveLength(1)
    api.assertNoLeak()
  })

  test('เติมล็อตเดิมที่ % ทองไม่ตรงใบงาน -> เตือนและถามก่อน', async ({ page }) => {
    const api = await openPlan(page, {
      stocks: [planStock(1, { topUpStockNumber: 'DK90K010' })],
      lots: [
        {
          stockNumber: 'DK90K010',
          locationCode: 'MAIN',
          productionType: 'White Gold',
          productionTypeSize: '9K',
          qty: 1,
          qtyAvailable: 1,
          status: 'IN_STOCK'
        }
      ]
    })

    await expect(page.getByText('ล็อต DK90K010 เป็น 9K แต่ใบงานเป็น 18K')).toBeVisible()
    await selectRows(page, 1)
    await save(page)
    await expect(page.locator('.modal-container')).toContainText('ถ้ารับเลย สินค้าจะรวมเข้าล็อต 9K')
    expect(api.callsTo('ReceiptProduction/Confirm')).toHaveLength(0)
    api.assertNoLeak()
  })

  test('รหัสที่มีในคลังแล้วคนละสี -> เตือนว่าจะแสดงตามรหัสเดิม', async ({ page }) => {
    const api = await openPlan(page, {
      stocks: [planStock(1)],
      extra: {
        'ReceiptLot/SkuGold': [
          {
            productNumber: 'RG-100-1',
            skuCode: 'S1',
            productionType: 'Yellow Gold',
            productionTypeSize: '18K'
          }
        ]
      }
    })

    await expect(page.getByText('รหัส RG-100-1 มีในคลังแล้วเป็น ทองเหลือง 18K')).toBeVisible()
    await selectRows(page, 1)
    await save(page)
    await expect(page.locator('.modal-container')).toContainText(
      'ถ้ารับเลย สินค้าในคลังจะแสดงเป็น ทองเหลือง 18K ตามรหัสเดิม'
    )
    api.assertNoLeak()
  })

  test('ตรวจรหัสกับคลังไม่ได้ -> ยังรับสินค้าได้', async ({ page }) => {
    const api = await openPlan(page, {
      stocks: [planStock(1)],
      extra: {
        'ReceiptLot/SkuGold': { status: 500, body: { message: 'boom' } }
      }
    })

    await selectRows(page, 1)
    await save(page)
    const dialog = page.locator('.modal-container').filter({ hasText: 'ตรวจรหัส RG-100-1 ไม่ได้' })
    await expect(dialog).toContainText('ตรวจข้อมูลทองไม่สำเร็จ')
    await dialog.getByRole('button', { name: 'รับต่อโดยไม่ตรวจ' }).click()
    await page.getByRole('button', { name: 'ยืนยัน', exact: true }).click()
    await expect.poll(() => api.callsTo('ReceiptProduction/Confirm').length).toBe(1)
    api.assertNoLeak()
  })

  test('บันทึกร่างติดกันและรับเข้าคลังส่ง receiptVersion ล่าสุด, โดนปฏิเสธข้อมูลยังอยู่', async ({
    page
  }) => {
    let drafts = 0
    const message = 'ข้อมูลใบรับสินค้ามีการเปลี่ยนแปลง กรุณาโหลดหน้าใหม่แล้วทำรายการอีกครั้ง'
    const api = await openPlan(page, {
      stocks: [planStock(1)],
      extra: {
        'ReceiptProduction/GetPlan': {
          gold: 'White Gold',
          goldSize: '18K',
          qtyRunning: 0,
          wo: 'WO1',
          woNumber: 1,
          receiptNumber: 'RC1',
          receiptVersion: '0',
          productName: 'Ring',
          mold: 'M1',
          breakDown: [],
          gems: [],
          stocks: [planStock(1)]
        },
        'ReceiptProduction/Darft': () => ({ status: 'success', receiptVersion: `v${++drafts}` }),
        'ReceiptProduction/Confirm': { status: 400, body: { message } }
      }
    })
    const draft = page.getByRole('button', { name: 'บันทึกร่าง' })
    const popupOk = page.locator('.swal2-confirm')

    await draft.click()
    await popupOk.click()
    await draft.click()
    await popupOk.click()
    expect(api.callsTo('ReceiptProduction/Darft').map((c) => c.body.receiptVersion)).toEqual([
      '0',
      'v1'
    ])

    await selectRows(page, 1)
    await save(page)
    await page.getByRole('button', { name: 'ยืนยัน', exact: true }).click()
    await expect(page.locator('.swal2-popup')).toContainText(message)
    await popupOk.click()

    expect(api.callsTo('ReceiptProduction/Confirm')[0].body.receiptVersion).toBe('v2')
    expect(api.callsTo('ReceiptProduction/GetPlan')).toHaveLength(1)
    // ปุ่มบันทึกใช้ได้ต่อ = รายการที่เลือกไม่ถูกล้าง
    await expect(page.getByRole('button', { name: 'บันทึกเข้าคลัง' })).toBeEnabled()
    api.assertNoLeak()
  })
})
