import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import StepManualGeneric from './StepManualGeneric.vue'

const ModalView = {
  props: ['showModal'],
  emits: ['closeModal'],
  template: '<div><slot name="title" /><slot name="content" /></div>'
}

const sections = [
  {
    key: 'order',
    label: 'Order',
    steps: [
      { title: 'A', desc: 'a', image: '/a.png' },
      { title: 'B', desc: 'b', image: '/b.png', warning: 'careful' }
    ]
  },
  { key: 'tax', label: 'Tax', steps: [{ title: 'C', desc: 'c', image: '/c.png' }] }
]

const factory = (props = {}) =>
  mount(StepManualGeneric, {
    props: { isShow: true, title: 'Manual', sections, ...props },
    global: { plugins: [PrimeVue], stubs: { ModalView } }
  })

const numbers = (wrapper) => wrapper.findAll('.manual-step__number').map((n) => n.text())
const activeTab = (wrapper) => wrapper.find('[role="tab"].tab-view-generic__tab--active').text()
const clickTab = (wrapper, label) =>
  wrapper
    .findAll('button[role="tab"]')
    .find((t) => t.text() === label)
    .trigger('click')

describe('StepManualGeneric', () => {
  it('shows one tab per section and opens the first one by default', () => {
    const wrapper = factory()
    expect(wrapper.findAll('button[role="tab"]').map((t) => t.text())).toEqual(['Order', 'Tax'])
    expect(activeTab(wrapper)).toBe('Order')
    expect(numbers(wrapper)).toEqual(['1', '2'])
    expect(wrapper.find('img').attributes('alt')).toBe('A')
  })

  it('numbers steps continuously across tabs', async () => {
    const wrapper = factory()
    await clickTab(wrapper, 'Tax')
    expect(numbers(wrapper)).toContain('3')
  })

  it('opens at initialSection and resets to it on reopen', async () => {
    const wrapper = factory({ initialSection: 'tax' })
    expect(activeTab(wrapper)).toBe('Tax')
    expect(numbers(wrapper)).toEqual(['3'])

    await clickTab(wrapper, 'Order')
    await wrapper.setProps({ isShow: false })
    await wrapper.setProps({ isShow: true })

    expect(activeTab(wrapper)).toBe('Tax')
    expect(numbers(wrapper)).toEqual(['3'])
  })

  it('renders the warning box only for steps that have one, between description and image', () => {
    const wrapper = factory()
    const warnings = wrapper.findAll('.manual-step__warning')
    expect(warnings).toHaveLength(1)
    expect(warnings[0].text()).toBe('careful')
    expect(warnings[0].element.previousElementSibling.tagName).toBe('P')
    expect(warnings[0].element.nextElementSibling.tagName).toBe('IMG')
  })

  it('hides tabs when there is a single section', () => {
    const wrapper = factory({ sections: [sections[0]] })
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false)
    expect(numbers(wrapper)).toEqual(['1', '2'])
  })

  it('scrolls back to the top on tab change and on reopen', async () => {
    const wrapper = factory()
    const scroller = () => wrapper.find('.p-tabview-panels').element

    scroller().scrollTop = 300
    await clickTab(wrapper, 'Tax')
    await wrapper.vm.$nextTick()
    expect(scroller().scrollTop).toBe(0)

    scroller().scrollTop = 300
    await wrapper.setProps({ isShow: false })
    await wrapper.setProps({ isShow: true })
    await wrapper.vm.$nextTick()
    expect(scroller().scrollTop).toBe(0)
  })

  it('shows several images and multi-line descriptions', () => {
    const steps = [{ title: 'M', desc: ['line 1', 'line 2'], images: ['/1.png', '/2.png'] }]
    const wrapper = factory({ sections: [{ key: 'order', label: 'Order', steps }] })
    expect(wrapper.findAll('img').map((i) => i.attributes('src'))).toEqual(['/1.png', '/2.png'])
    expect(wrapper.find('.manual-step__desc').element.textContent).toBe('line 1\nline 2')
  })

  it('goes to the next section from the button at the end of a tab, except on the last one', async () => {
    const nextLabel = ({ label, number }) => `Next ${label} ${number}`
    const wrapper = factory({ nextLabel })
    const next = () => wrapper.findAll('.manual-step__next button')
    expect(next().map((b) => b.text())).toEqual(['Next Tax 3'])

    wrapper.find('.p-tabview-panels').element.scrollTop = 300
    await next()[0].trigger('click')
    await wrapper.vm.$nextTick()

    expect(activeTab(wrapper)).toBe('Tax')
    expect(wrapper.find('.p-tabview-panels').element.scrollTop).toBe(0)
    const lastPanel = wrapper.findAll('[role="tabpanel"]').at(-1)
    expect(lastPanel.find('.manual-step__next').exists()).toBe(false)
  })

  it('forwards closeModal', () => {
    const wrapper = factory()
    wrapper.findComponent(ModalView).vm.$emit('closeModal')
    expect(wrapper.emitted('closeModal')).toHaveLength(1)
  })
})
