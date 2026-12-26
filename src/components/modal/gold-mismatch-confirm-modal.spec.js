import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import GoldMismatchConfirmModal from './gold-mismatch-confirm-modal.vue'

const mountModal = () =>
  mount(GoldMismatchConfirmModal, {
    props: {
      isShow: true,
      rows: [{ key: 'R1', label: 'R1', warnings: ['เตือน 1', 'เตือน 2'], consequences: ['ผล'] }]
    },
    global: {
      mocks: { $t: (key) => key },
      stubs: {
        modal: {
          template: '<div><slot name="title" /><slot name="content" /><slot name="action" /></div>'
        },
        ButtonGeneric: {
          props: ['label'],
          emits: ['click'],
          template: '<button @click="$emit(\'click\')">{{ label }}</button>'
        }
      }
    }
  })

describe('GoldMismatchConfirmModal', () => {
  it('แสดงรหัส คำเตือน และผลที่จะบันทึก', () => {
    const text = mountModal().text()
    for (const expected of ['R1', 'เตือน 1', 'เตือน 2', 'ผล', 'planWrongNote'])
      expect(text).toContain(expected)
  })

  it('ทุกแถวตรวจไม่ได้ -> หัวข้อ/ปุ่มแยก และไม่พูดถึงใบงานผิด', async () => {
    const wrapper = mountModal()
    await wrapper.setProps({
      rows: [{ key: 'R1', label: 'R1', warnings: ['x'], consequences: [], uncheckedOnly: true }]
    })
    const text = wrapper.text()
    expect(text).toContain('uncheckedTitle')
    expect(text).toContain('confirmUnchecked')
    expect(text).not.toContain('planWrongNote')
  })

  it('ปุ่มกลับไปแก้ emit edit / รับต่อ emit confirm', async () => {
    const wrapper = mountModal()
    const [back, proceed] = wrapper.findAll('button')
    await back.trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    await proceed.trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })
})
