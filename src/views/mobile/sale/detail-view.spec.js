import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import DetailView from './detail-view.vue'
import InvoiceCreationForm from './components/invoice-creation-form.vue'

vi.mock('@/services/alert/sweetAlerts.js', () => {
  const confirmSubmit = vi.fn((msg, title, cb) => cb({ isConfirmed: true }))
  const warning = vi.fn()
  const success = vi.fn()
  const error = vi.fn()
  const swAlert = { confirmSubmit, warning, success, error }
  return { default: swAlert, confirmSubmit, warning, success, error }
})

const mockFetchGet = vi.fn()
const mockConfirmStockItems = vi.fn()
vi.mock('@/stores/modules/api/sale/sale-order-store.js', () => ({
  usrSaleOrderApiStore: vi.fn(() => ({
    fetchGet: mockFetchGet,
    confirmStockItems: mockConfirmStockItems
  }))
}))

const mockFetchCreate = vi.fn()
vi.mock('@/stores/modules/api/sale/invoice-store.js', () => ({
  useInvoiceApiStore: vi.fn(() => ({ fetchCreate: mockFetchCreate }))
}))

const mockDepositFetchList = vi.fn()
vi.mock('@/stores/modules/api/sale/sale-order-deposit-store.js', () => ({
  usrSaleOrderDepositApiStore: vi.fn(() => ({ fetchList: mockDepositFetchList }))
}))

vi.mock('@/stores/modules/api/stock/product-api.js', () => ({
  usrStockProductApiStore: vi.fn(() => ({}))
}))
vi.mock('@/services/helper/pdf/sale-order/sale-order-pdf-builder.js', () => ({
  SaleOrderPdfBuilder: vi.fn()
}))
vi.mock('@/views/mobile/scan/components/qr-scanner.vue', () => ({
  default: { name: 'QrScanner', render: () => null }
}))
vi.mock('@/services/permission/margin-access.js', () => ({ hasMarginAccess: () => false }))

const line = (lineKey, stockNumber = 'S1') => ({
  ...(lineKey ? { lineKey } : {}),
  stockNumber,
  qty: 1,
  appraisalPrice: 1000,
  discountPercent: 0
})

const soResponse = ({ items = [line('k1')], copyItems = [], stockConfirm = [], vat = 7 } = {}) => ({
  soNumber: 'SO-0001',
  currencyUnit: 'THB',
  currencyRate: 1,
  vat,
  data: JSON.stringify({ stockItems: items, copyItems }),
  stockConfirm
})

const ROW_IDS = { k1: 11, k2: 12 }

const confirmedRow = (lineKey, stockNumber = 'S1', extra = {}) => ({
  id: ROW_IDS[lineKey] || 99,
  lineKey,
  stockNumber,
  isConfirm: true,
  isInvoice: false,
  ...extra
})

const axiosError = () => Object.assign(new Error('fail'), { handledByAxios: true })

async function openForm() {
  const wrapper = mount(DetailView, {
    global: {
      mocks: {
        $t: (key) => key,
        $route: { params: { soNumber: 'SO-0001' }, query: { openInvoice: 'true' } },
        $router: { push: vi.fn() }
      },
      stubs: { AutoCompleteGeneric: true, InputTextGeneric: true, SoItemCard: true }
    }
  })
  await flushPromises()
  return wrapper
}

const form = (wrapper) => wrapper.findComponent(InvoiceCreationForm)
const createBtn = (wrapper) => form(wrapper).find('.action-buttons .mobile-btn-success')
const press = async (wrapper) => {
  await createBtn(wrapper).trigger('click')
  await flushPromises()
}

describe('MobileSaleDetailView — ออกใบแจ้งหนี้ล้มแล้วกดซ้ำ (TK202612230005)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchGet.mockReset().mockResolvedValue(soResponse())
    mockConfirmStockItems.mockReset().mockResolvedValue({ success: true })
    mockFetchCreate.mockReset().mockResolvedValue({ invoiceNumber: 'INV-1' })
    mockDepositFetchList.mockReset().mockResolvedValue({ balance: 500, totalReceived: 500 })
  })

  it('เติม VAT จาก soData.vat', async () => {
    const wrapper = await openForm()
    expect(form(wrapper).vm.vatPercent).toBe(7)
  })

  it('fetchCreate ล้มครั้งแรก กดซ้ำ -> ยืนยันครั้งเดียว และค่าฟอร์มอยู่ครบ', async () => {
    mockFetchGet
      .mockResolvedValueOnce(soResponse())
      .mockResolvedValue(soResponse({ stockConfirm: [confirmedRow('k1')] }))
    mockFetchCreate.mockRejectedValueOnce(axiosError())

    const wrapper = await openForm()
    const vm = form(wrapper).vm
    vm.dkInvoiceNumber = 'DK-9'
    vm.specialDiscount = 10
    vm.vatPercent = 3
    vm.onDepositApplyInput(200)

    await press(wrapper)
    expect(form(wrapper).vm.$.uid).toBe(vm.$.uid)
    await press(wrapper)

    expect(mockConfirmStockItems).toHaveBeenCalledTimes(1)
    expect(mockConfirmStockItems.mock.calls[0][0].stockItems[0].lineKey).toBe('k1')
    expect(mockFetchCreate).toHaveBeenCalledTimes(2)
    const sent = mockFetchCreate.mock.calls[1][0].formValue
    expect(sent).toMatchObject({ dkInvoiceNumber: 'DK-9', specialDiscount: 10, vat: 3, deposit: 200 })
    expect(sent.items).toHaveLength(1)
  })

  it('confirmStockItems ถูก reject -> โหลด SO ใหม่ และยังกดซ้ำได้', async () => {
    mockConfirmStockItems.mockRejectedValueOnce(axiosError())
    const wrapper = await openForm()

    await press(wrapper)

    expect(mockFetchCreate).not.toHaveBeenCalled()
    expect(mockFetchGet).toHaveBeenCalledTimes(2)
    expect(createBtn(wrapper).attributes('disabled')).toBeUndefined()
  })

  it('กดซ้ำระหว่างกำลังส่ง/กำลังโหลดใหม่ -> ปุ่มล็อก ฟอร์มไม่ unmount', async () => {
    let resolveReload
    const confirmed = soResponse({ stockConfirm: [confirmedRow('k1')] })
    mockFetchGet
      .mockResolvedValueOnce(confirmed)
      .mockImplementationOnce(() => new Promise((resolve) => (resolveReload = resolve)))
    mockFetchCreate.mockRejectedValueOnce(axiosError())
    const wrapper = await openForm()
    const vm = form(wrapper).vm

    await press(wrapper)

    expect(form(wrapper).vm.$.uid).toBe(vm.$.uid)
    expect(createBtn(wrapper).attributes('disabled')).toBeDefined()
    await vm.createInvoice()
    expect(mockFetchCreate).toHaveBeenCalledTimes(1)

    resolveReload(confirmed)
    await flushPromises()
    expect(createBtn(wrapper).attributes('disabled')).toBeUndefined()
  })

  it('โหลดใหม่หลังยืนยันล้ม -> ไม่ออกใบ ล็อกปุ่ม (แม้เปิดฟอร์มใหม่) และกดโหลดใหม่ได้', async () => {
    mockFetchGet
      .mockResolvedValueOnce(soResponse())
      .mockRejectedValueOnce(axiosError())
      .mockResolvedValue(soResponse({ stockConfirm: [confirmedRow('k1')] }))
    const wrapper = await openForm()

    await press(wrapper)
    expect(mockFetchCreate).not.toHaveBeenCalled()
    expect(mockFetchGet).toHaveBeenCalledTimes(2)
    expect(createBtn(wrapper).attributes('disabled')).toBeDefined()
    expect(form(wrapper).text()).toContain('view.mobile.sale.invoiceReloadFailed')

    wrapper.vm.showInvoiceForm = false
    await flushPromises()
    wrapper.vm.showInvoiceForm = true
    await flushPromises()
    expect(createBtn(wrapper).attributes('disabled')).toBeDefined()

    await form(wrapper).find('[data-test="reload-so"]').trigger('click')
    await flushPromises()
    expect(createBtn(wrapper).attributes('disabled')).toBeUndefined()

    await press(wrapper)
    expect(mockConfirmStockItems).toHaveBeenCalledTimes(1)
    expect(mockFetchCreate.mock.calls[0][0].formValue.items[0].saleOrderProductId).toBe(11)
  })

  it('โหลดใหม่แล้วรายการ isInvoice ถูกตัดออกจากที่เลือกและไม่ถูกส่ง', async () => {
    const items = [line('k1', 'S1'), line('k2', 'S2')]
    const rows = [confirmedRow('k1', 'S1'), confirmedRow('k2', 'S2')]
    mockFetchGet
      .mockResolvedValueOnce(soResponse({ items, stockConfirm: rows }))
      .mockResolvedValue(
        soResponse({ items, stockConfirm: [{ ...rows[0], isInvoice: true }, rows[1]] })
      )
    mockFetchCreate.mockRejectedValueOnce(axiosError())
    const wrapper = await openForm()

    await press(wrapper)
    expect(form(wrapper).vm.selectedItems).toEqual(['k2'])
    await press(wrapper)

    const sent = mockFetchCreate.mock.calls[1][0].formValue.items
    expect(sent.map((i) => i.saleOrderProductId)).toEqual([12])
  })

  it('DB=K1 แต่ JSON=K2 เลขเดียวกัน -> ถือว่ายืนยันแล้ว ไม่ยืนยันซ้ำ', async () => {
    mockFetchGet.mockResolvedValue(
      soResponse({ items: [line('k2')], stockConfirm: [confirmedRow('k1')] })
    )
    const wrapper = await openForm()

    await press(wrapper)

    expect(mockConfirmStockItems).not.toHaveBeenCalled()
    expect(mockFetchCreate.mock.calls[0][0].formValue.items[0].saleOrderProductId).toBe(11)
  })

  it('เลขซ้ำ บรรทัดหนึ่งออกใบแล้ว -> อีกบรรทัดยืนยันและออกใบด้วย id ของตัวเอง', async () => {
    const items = [line('k1'), line('k2')]
    const invoiced = confirmedRow('k1', 'S1', { isInvoice: true })
    mockFetchGet
      .mockResolvedValueOnce(soResponse({ items, stockConfirm: [invoiced] }))
      .mockResolvedValue(soResponse({ items, stockConfirm: [invoiced, confirmedRow('k2')] }))
    const wrapper = await openForm()

    await press(wrapper)

    expect(mockConfirmStockItems.mock.calls[0][0].stockItems.map((i) => i.lineKey)).toEqual(['k2'])
    const sent = mockFetchCreate.mock.calls[0][0].formValue.items
    expect(sent.map((i) => i.saleOrderProductId)).toEqual([12])
  })

  it('เลขซ้ำ เลือกบรรทัดเดียว -> คงการเลือกหลังโหลดใหม่ และส่งเฉพาะบรรทัดนั้น', async () => {
    const items = [line('k1'), line('k2')]
    mockFetchGet
      .mockResolvedValueOnce(soResponse({ items }))
      .mockResolvedValue(soResponse({ items, stockConfirm: [confirmedRow('k2')] }))
    mockFetchCreate.mockRejectedValueOnce(axiosError())
    const wrapper = await openForm()
    await form(wrapper).findAll('.selectable-item')[0].trigger('click')

    await press(wrapper)
    expect(form(wrapper).vm.selectedItems).toEqual(['k2'])
    await press(wrapper)

    expect(mockConfirmStockItems).toHaveBeenCalledTimes(1)
    const sent = mockFetchCreate.mock.calls[1][0].formValue.items
    expect(sent.map((i) => i.saleOrderProductId)).toEqual([12])
  })

  it.each([
    [200, 100],
    [50, 50]
  ])('ออกใบล้ม -> โหลดยอดมัดจำใหม่ (พิมพ์ %i เหลือ %i)', async (typed, expected) => {
    mockFetchGet.mockResolvedValue(soResponse({ stockConfirm: [confirmedRow('k1')] }))
    mockDepositFetchList
      .mockResolvedValueOnce({ balance: 500, totalReceived: 500 })
      .mockResolvedValue({ balance: 100, totalReceived: 500 })
    mockFetchCreate.mockRejectedValueOnce(axiosError())
    const wrapper = await openForm()
    form(wrapper).vm.onDepositApplyInput(typed)

    await press(wrapper)

    expect(form(wrapper).vm.soDepositBalance).toBe(100)
    expect(form(wrapper).vm.depositApplyAmount).toBe(expected)
  })

  it('โหลดยอดมัดจำใหม่ล้ม (store คืนยอด 0) -> คงยอดเดิม', async () => {
    mockFetchGet.mockResolvedValue(soResponse({ stockConfirm: [confirmedRow('k1')] }))
    mockDepositFetchList
      .mockResolvedValueOnce({ balance: 500, totalReceived: 500 })
      .mockResolvedValue({ balance: 0, totalReceived: 0, deposits: [] })
    mockFetchCreate.mockRejectedValueOnce(axiosError())
    const wrapper = await openForm()

    await press(wrapper)

    expect(form(wrapper).vm.soDepositBalance).toBe(500)
  })

  it('เลขซ้ำสองบรรทัด จับคู่ด้วย lineKey — ยืนยันเฉพาะบรรทัดที่ยังไม่ยืนยัน', async () => {
    mockFetchGet.mockResolvedValue(
      soResponse({
        items: [line('k1'), line('k2')],
        stockConfirm: [{ lineKey: 'k1', stockNumber: 'S1', isConfirm: false }, confirmedRow('k2')]
      })
    )
    const wrapper = await openForm()

    expect(wrapper.vm.stockItems.map((i) => i.isConfirm)).toEqual([false, true])
    await press(wrapper)

    const sent = mockConfirmStockItems.mock.calls[0][0].stockItems
    expect(sent.map((i) => i.lineKey)).toEqual(['k1'])
  })

  it('แถวยืนยันแล้วที่ lineKey ไร้เจ้าของ ถูกจับได้ครั้งเดียว', async () => {
    mockFetchGet.mockResolvedValue(
      soResponse({ items: [line('k1'), line('k2')], stockConfirm: [confirmedRow('other')] })
    )
    const wrapper = await openForm()

    expect(wrapper.vm.stockItems.map((i) => !!i.isConfirm)).toEqual([true, false])
  })

  it.each([
    ['มี lineKey', 'k9'],
    ['ไม่มี lineKey', null]
  ])('บรรทัด%s ไม่แย่งแถวที่ lineKey มีเจ้าของ (copyItems)', async (_, lineKey) => {
    mockFetchGet.mockResolvedValue(
      soResponse({
        items: [line(lineKey)],
        copyItems: [{ lineKey: 'c1', stockNumber: null }],
        stockConfirm: [confirmedRow('c1')]
      })
    )
    const wrapper = await openForm()

    expect(!!wrapper.vm.stockItems[0].isConfirm).toBe(false)
  })

  const cancel = async (wrapper) => {
    await form(wrapper).find('.action-buttons .mobile-btn-outline:not([data-test])').trigger('click')
    await flushPromises()
  }

  it('ยกเลิกฟอร์มขณะข้อมูลเก่า -> โหลดใบใหม่ทั้งหน้า และล้างสถานะล็อก', async () => {
    mockFetchGet
      .mockResolvedValueOnce(soResponse())
      .mockRejectedValueOnce(axiosError())
      .mockResolvedValue(soResponse({ stockConfirm: [confirmedRow('k1')] }))
    const wrapper = await openForm()
    await press(wrapper)

    await cancel(wrapper)

    expect(form(wrapper).exists()).toBe(false)
    expect(mockFetchGet).toHaveBeenCalledTimes(3)
    expect(wrapper.vm.isSoStale).toBe(false)
    expect(wrapper.vm.stockItems[0].isConfirm).toBe(true)
  })

  it('ยกเลิกขณะข้อมูลเก่าแล้วโหลดล้ม -> หน้า error และลองอีกครั้งได้', async () => {
    mockFetchGet
      .mockResolvedValueOnce(soResponse())
      .mockRejectedValueOnce(axiosError())
      .mockRejectedValueOnce(axiosError())
      .mockResolvedValue(soResponse())
    const wrapper = await openForm()
    await press(wrapper)

    await cancel(wrapper)

    expect(wrapper.find('.mobile-empty-state').exists()).toBe(true)
    await wrapper.find('.mobile-empty-state button').trigger('click')
    await flushPromises()
    expect(wrapper.find('.mobile-empty-state').exists()).toBe(false)
    expect(wrapper.vm.isSoStale).toBe(false)
  })

  it('ยกเลิกตอนข้อมูลไม่เก่า -> ปิดเฉยๆ ไม่โหลดใหม่', async () => {
    const wrapper = await openForm()

    await cancel(wrapper)

    expect(form(wrapper).exists()).toBe(false)
    expect(mockFetchGet).toHaveBeenCalledTimes(1)
  })

  it('ไม่มีรายการที่ออกใบได้ -> แสดงข้อความ', async () => {
    mockFetchGet.mockResolvedValue(
      soResponse({ stockConfirm: [confirmedRow('k1', 'S1', { isInvoice: true })] })
    )
    const wrapper = await openForm()

    expect(form(wrapper).text()).toContain('view.mobile.sale.invoiceNoAvailableItems')
  })

  it('ใบเก่าไม่มี lineKey -> payload ไม่มี lineKey', async () => {
    mockFetchGet.mockResolvedValue(soResponse({ items: [line(null)] }))
    const wrapper = await openForm()

    await press(wrapper)

    expect(mockConfirmStockItems.mock.calls[0][0].stockItems[0]).not.toHaveProperty('lineKey')
  })
})
