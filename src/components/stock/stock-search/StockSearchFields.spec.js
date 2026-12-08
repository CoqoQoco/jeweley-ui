import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import { createI18n } from 'vue-i18n'

import StockSearchFields from './StockSearchFields.vue'
import { createStockSearchForm } from '@/services/helper/stock/stock-search.js'

vi.mock('@/stores/modules/api/master-store.js', () => ({
  useMasterApiStore: () => ({
    gem: [],
    productType: [],
    gold: [],
    goldSize: [],
    fetchGem: vi.fn(),
    fetchProductType: vi.fn(),
    fetchGold: vi.fn(),
    fetchGoldSize: vi.fn()
  })
}))
vi.mock('@/stores/modules/api/stock/stock-location-api.js', () => ({
  useStockLocationApiStore: () => ({ all: [], fetchAllForMap: vi.fn() })
}))
vi.mock('@/services/permission/stock-rfid-access.js', () => ({ hasRfidViewAccess: () => false }))

const i18n = createI18n({
  legacy: false,
  locale: 'th',
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    th: {
      view: { stock: { product: { woPlaceholder: '6911010 หรือ 6911010-3', woExactLabel: 'ค้นเลขแผนผลิตตรงตัว' } } }
    }
  }
})

const mountIt = (fields, modelValue = createStockSearchForm()) =>
  mount(StockSearchFields, { props: { fields, modelValue }, global: { plugins: [PrimeVue, i18n] } })

describe('StockSearchFields', () => {
  it('render เฉพาะ field ที่ส่งมา และใช้ placeholder เดิม', () => {
    const wrapper = mountIt(['productNumber', 'mold'])
    expect(wrapper.findAll('.title-text')).toHaveLength(2)
    expect(wrapper.find('input[placeholder="EX: R08X50XXXL"]').exists()).toBe(true)
    expect(wrapper.find('input[placeholder="EX: CN-2400XX"]').exists()).toBe(true)
    expect(wrapper.find('input[placeholder="EX: A0211XX"]').exists()).toBe(false)
  })

  it('woText มี placeholder ใหม่ + checkbox ตรงตัวติ๊กไว้ตามค่าเริ่มต้น', () => {
    const wrapper = mountIt(['woText'])
    expect(wrapper.find('input[placeholder="6911010 หรือ 6911010-3"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('ค้นเลขแผนผลิตตรงตัว')
    expect(wrapper.find('input[type="checkbox"]').element.checked).toBe(true)
  })

  it('checkbox emit ค่าที่ตั้ง (ไม่ toggle) โดยไม่แก้ modelValue เดิม', async () => {
    const form = createStockSearchForm()
    const wrapper = mountIt(['woText'], form)
    await wrapper.find('input[type="checkbox"]').setValue(false)
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0].woTextExact).toBe(false)
    expect(form.woTextExact).toBe(true)
  })

  it('พิมพ์ในช่อง emit form ใหม่', async () => {
    const wrapper = mountIt(['mold'])
    await wrapper.find('input').setValue('cn-1')
    expect(wrapper.emitted('update:modelValue')[0][0].mold).toBe('cn-1')
  })

  it('nonClearable ซ่อนปุ่มล้างของ dropdown ที่ระบุ', () => {
    const form = createStockSearchForm({ pieceStatus: 'IN_STOCK' })
    const clearable = mountIt(['pieceStatus'], form)
    const locked = mount(StockSearchFields, {
      props: { fields: ['pieceStatus'], modelValue: form, nonClearable: ['pieceStatus'] },
      global: { plugins: [PrimeVue, i18n] }
    })
    expect(clearable.find('.p-dropdown-clear-icon').exists()).toBe(true)
    expect(locked.find('.p-dropdown-clear-icon').exists()).toBe(false)
  })
})
