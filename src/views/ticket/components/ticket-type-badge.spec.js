import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TicketTypeBadge from './ticket-type-badge.vue'

const mountBadge = (type) =>
  mount(TicketTypeBadge, {
    props: { type },
    global: { mocks: { $t: (k) => k } }
  })

describe('TicketTypeBadge', () => {
  it.each([
    [1, 'view.ticket.type.bug', 'type-bug'],
    [2, 'view.ticket.type.feature', 'type-feature'],
    [3, 'view.ticket.type.audit', 'type-audit'],
    ['3', 'view.ticket.type.audit', 'type-audit']
  ])('แสดงประเภท %s', (type, text, cls) => {
    const w = mountBadge(type)
    expect(w.text()).toBe(text)
    expect(w.classes()).toContain(cls)
  })

  it.each([[9], [null]])('ประเภทไม่รู้จัก (%s) แสดง -', (type) => {
    const w = mountBadge(type)
    expect(w.text()).toBe('-')
    expect(w.classes()).not.toContain('type-badge')
  })
})
