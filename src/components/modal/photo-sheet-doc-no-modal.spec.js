import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import PhotoSheetDocNoModal from './photo-sheet-doc-no-modal.vue'

function createWrapper(props = {}) {
  return shallowMount(PhotoSheetDocNoModal, {
    global: {
      mocks: { $t: (key) => key },
      stubs: {
        modal: {
          template: '<div><slot name="title" /><slot name="content" /><slot name="action" /></div>',
          props: ['showModal']
        }
      }
    },
    props: { modelValue: true, defaultDocNo: 'QT-001', ...props }
  })
}

describe('PhotoSheetDocNoModal', () => {
  it('ตั้งค่าเริ่มต้นเป็นเลขเอกสารเดิม', () => {
    expect(createWrapper().vm.docNo).toBe('QT-001')
  })

  it('เปิดซ้ำ → รีเซ็ตกลับเป็นเลขเดิม', async () => {
    const wrapper = createWrapper({ modelValue: false })
    wrapper.vm.docNo = 'แก้แล้ว'
    await wrapper.setProps({ modelValue: true })
    expect(wrapper.vm.docNo).toBe('QT-001')
  })

  it('onConfirm: emit confirm ด้วยค่าที่ trim แล้วและปิด dialog', () => {
    const wrapper = createWrapper()
    wrapper.vm.docNo = '  X-9  '
    wrapper.vm.onConfirm()
    expect(wrapper.emitted('confirm')[0]).toEqual(['X-9', { perPage: 16 }])
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([false])
  })

  it('เคลียร์ทั้งหมด → confirm ด้วยสตริงว่าง (ไม่ fallback เลขเดิม)', () => {
    const wrapper = createWrapper()
    wrapper.vm.docNo = '   '
    wrapper.vm.onConfirm()
    expect(wrapper.emitted('confirm')[0]).toEqual(['', { perPage: 16 }])
  })

  it('onCancel: ปิดโดยไม่ emit confirm', () => {
    const wrapper = createWrapper()
    wrapper.vm.onCancel()
    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([false])
  })

  it('perPage เริ่มต้น = defaultPerPage', () => {
    expect(createWrapper().vm.perPage).toBe(16)
    expect(createWrapper({ defaultPerPage: 20 }).vm.perPage).toBe(20)
  })

  it('เลือก perPage แล้ว emit (docNo, { perPage })', () => {
    const wrapper = createWrapper()
    wrapper.vm.perPage = 30
    wrapper.vm.onConfirm()
    expect(wrapper.emitted('confirm')[0]).toEqual(['QT-001', { perPage: 30 }])
  })

  it('options ตาม perPageOptions และ hint ตาม layout', () => {
    const wrapper = createWrapper({ perPageOptions: [12, 42] })
    expect(wrapper.vm.perPageToggleOptions.map((o) => o.value)).toEqual([12, 42])
    wrapper.vm.perPage = 42
    expect(wrapper.vm.currentLayout).toMatchObject({ cols: 6, rows: 7 })
  })

  it('เปิดซ้ำ → perPage กลับเป็น defaultPerPage', async () => {
    const wrapper = createWrapper({ modelValue: false, defaultPerPage: 20 })
    wrapper.vm.perPage = 42
    await wrapper.setProps({ modelValue: true })
    expect(wrapper.vm.perPage).toBe(20)
  })

  it('docNoPrefix: ตัด "INVOICE NO:" ที่ผู้ใช้พิมพ์เองนำหน้า (ไม่ซ้ำ)', () => {
    const wrapper = createWrapper({ docNoPrefix: 'INVOICE NO: ' })
    wrapper.vm.docNo = 'invoice no:  ZE-5'
    wrapper.vm.onConfirm()
    expect(wrapper.emitted('confirm')[0][0]).toBe('ZE-5')
  })

  it('ไม่มี docNoPrefix: ไม่ตัดอะไร', () => {
    const wrapper = createWrapper()
    wrapper.vm.docNo = 'INVOICE NO: 1'
    wrapper.vm.onConfirm()
    expect(wrapper.emitted('confirm')[0][0]).toBe('INVOICE NO: 1')
  })

  it('เปิด modal → focus ช่องเลขที่', async () => {
    const wrapper = shallowMount(PhotoSheetDocNoModal, {
      attachTo: document.body,
      global: {
        mocks: { $t: (key) => key },
        stubs: {
          modal: { template: '<div><slot name="content" /></div>', props: ['showModal'] },
          InputTextGeneric: { template: '<div><input class="doc-no-input" /></div>' }
        }
      },
      props: { modelValue: false, defaultDocNo: 'QT-001' }
    })
    await wrapper.setProps({ modelValue: true })
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(wrapper.find('.doc-no-input').element)
    wrapper.unmount()
  })
})
