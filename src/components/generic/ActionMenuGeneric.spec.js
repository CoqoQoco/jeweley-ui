import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import PrimeVue from 'primevue/config'

import ActionMenuGeneric from './ActionMenuGeneric.vue'

let wrapper

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

const openMenu = async (items) => {
  wrapper = mount(ActionMenuGeneric, {
    props: { label: 'menu', items },
    global: { plugins: [PrimeVue], stubs: { transition: false } },
    attachTo: document.body
  })
  await wrapper.find('button').trigger('click')
  await nextTick()
}

describe('ActionMenuGeneric', () => {
  it('puts action-menu-panel on the teleported panel', async () => {
    await openMenu([{ label: 'ok' }])
    const panel = document.body.querySelector('.action-menu-panel')
    expect(panel).not.toBeNull()
    expect(panel.classList.contains('p-menu-overlay')).toBe(true)
  })

  it('does not run a locked item command and shows its hint', async () => {
    const locked = vi.fn()
    const open = vi.fn()
    await openMenu([
      { label: 'locked', disabled: true, hint: 'why locked', command: locked },
      { label: 'open', command: open }
    ])
    const rows = document.body.querySelectorAll('.action-menu-panel .p-menuitem-content')
    expect(rows[0].querySelector('.action-menu-item__hint').textContent).toBe('why locked')
    expect(rows[0].querySelector('.action-menu-item').classList.contains('action-menu-item--disabled')).toBe(true)

    rows[0].click()
    expect(locked).not.toHaveBeenCalled()
    rows[1].click()
    expect(open).toHaveBeenCalledTimes(1)
  })
})
