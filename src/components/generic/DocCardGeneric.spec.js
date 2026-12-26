import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import DocCardGeneric from './DocCardGeneric.vue'

const doc = {
  id: 1,
  kind: 'mock',
  title: 'Search',
  version: 2,
  approvedAt: '2026-12-19T03:00:00Z',
  createDate: '2026-12-19T03:00:00Z'
}

const mountCard = (props) => mount(DocCardGeneric, { props, global: { mocks: { $t: (k) => k } } })

describe('DocCardGeneric', () => {
  it('shows kind, title, version, date and approval, and emits select', async () => {
    const wrapper = mountCard({ doc, selected: true })
    expect(wrapper.text()).toContain('common.doc.kind.mock')
    expect(wrapper.find('.doc-card__meta').text()).toBe('v2 · 19/12/2026 · common.doc.approved')
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    await wrapper.trigger('click')
    expect(wrapper.emitted('select')[0]).toEqual([doc])
  })

  it('treats a missing approvedAt key as not approved', () => {
    const unapproved = { ...doc }
    delete unapproved.approvedAt
    expect(mountCard({ doc: unapproved }).find('.doc-card__meta').text()).toBe('v2 · 19/12/2026')
  })

  it('has no aria-pressed when not used as a choice and falls back to "read" for unknown kinds', () => {
    const wrapper = mountCard({ doc: { ...doc, kind: 'other', approvedAt: null }, hint: 'open' })
    expect(wrapper.attributes('aria-pressed')).toBeUndefined()
    expect(wrapper.find('.doc-card__kind').classes()).toContain('is-read')
    expect(wrapper.find('.doc-card__meta').text()).toBe('v2 · 19/12/2026 · open')
  })
})
