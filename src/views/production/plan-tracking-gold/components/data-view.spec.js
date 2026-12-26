import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DataView from './data-view.vue'
import api from '@/axios/axios-helper.js'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { get: vi.fn(), post: vi.fn() } } }))

const ITEMS = Array.from({ length: 20 }, (_, i) => ({
  productionPlanId: `WO99-${i + 1}`,
  returnWeight: 1.5,
  returnQTY: 2,
  remark: ''
}))

async function open(slip) {
  const wrapper = mount(DataView, {
    props: { isShow: true, modelMasterGold: [], modelMasterGoldSize: [], modelValue: {} },
    global: { stubs: { modal: { template: '<div><slot name="content" /></div>' } } }
  })
  await wrapper.setProps({ modelValue: slip })
  return wrapper
}

describe('PlanGold data-view', () => {
  it('แสดงครบทุกแถวทันทีโดยไม่เรียก API', async () => {
    const wrapper = await open({ items: ITEMS, returnCastBodyWeightTotal: 30 })

    for (const item of ITEMS) expect(wrapper.text()).toContain(item.productionPlanId)
    expect(wrapper.text()).not.toContain('ไม่มีรายการคืนตัวเรือน')
    expect(api.jewelry.post).not.toHaveBeenCalled()
  })

  it('น้ำหนัก จำนวน และยอดรวมเป็น null แสดง 0.00', async () => {
    const wrapper = await open({
      items: [{ productionPlanId: 'WO99-1', returnWeight: null, returnQTY: null }],
      returnCastBodyWeightTotal: null
    })

    expect(wrapper.text()).toContain('WO99-1')
    expect(wrapper.text()).toContain('0.00')
    const [row] = wrapper.vm.buildReturnBody()
    expect([row[2].text, row[4].text]).toEqual(['0.00', '0.00'])
  })

  it('เนื้อหา PDF มีเลขใบงานครบ รวมเลขที่ wo มีขีด', async () => {
    const items = [...ITEMS, { productionPlanId: 'WO-A-7', returnWeight: 1, returnQTY: 1 }]
    const wrapper = await open({ items })

    expect(wrapper.vm.buildReturnBody().map((row) => row[1].text)).toEqual(items.map((x) => x.productionPlanId))
  })
})
