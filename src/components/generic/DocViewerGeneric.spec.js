import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

import DocViewerGeneric from './DocViewerGeneric.vue'

const v = (id, version, extra = {}) => ({ id, kind: 'mock', title: 'Search', version, ...extra })
const shot = (id, title, createDate) => ({ id, kind: 'screenshot', title, version: 1, createDate })

const modalStub = {
  template: '<div class="modal-stub"><slot name="title" /><slot name="content" /><slot name="action" /></div>'
}

const mountViewer = (props = {}) =>
  mount(DocViewerGeneric, {
    props: {
      versions: [v(1, 1), v(2, 2)],
      loadLink: vi.fn((id) => Promise.resolve(`https://api.test/doc/${id}`)),
      ...props
    },
    global: { mocks: { $t: (k) => k }, stubs: { modal: modalStub } }
  })

describe('DocViewerGeneric', () => {
  afterEach(() => vi.useRealTimers())

  it('opens the latest version in a sandboxed iframe without allow-same-origin', async () => {
    const wrapper = mountViewer()
    await flushPromises()
    const frame = wrapper.find('iframe')
    expect(frame.attributes('src')).toBe('https://api.test/doc/2')
    expect(frame.attributes('sandbox')).toBe('allow-scripts allow-popups')
  })

  it('asks for a new link when switching version', async () => {
    const wrapper = mountViewer()
    await flushPromises()
    await wrapper.findAll('.toggle-group__btn')[0].trigger('click')
    await flushPromises()
    expect(wrapper.props('loadLink').mock.calls.map((c) => c[0])).toEqual([2, 1])
    expect(wrapper.find('iframe').attributes('src')).toBe('https://api.test/doc/1')
  })

  it('shows images in <img>, toggles actual size, and HTML stays in the sandboxed iframe', async () => {
    const wrapper = mountViewer({ versions: [v(1, 1, { contentType: 'image/png' })] })
    await flushPromises()
    const img = wrapper.find('img.doc-viewer__image')
    expect(img.attributes('alt')).toBe('Search')
    expect(img.attributes('referrerpolicy')).toBe('no-referrer')
    expect(wrapper.find('iframe').exists()).toBe(false)
    await wrapper.find('.doc-viewer__size').trigger('click')
    expect(img.classes()).toContain('is-actual')

    await wrapper.setProps({ versions: [v(3, 1, { kind: 'screenshot', contentType: 'text/html' })] })
    await flushPromises()
    expect(wrapper.find('iframe').exists()).toBe(true)
    expect(wrapper.find('.doc-viewer__size').exists()).toBe(false)
  })

  it('goes to the retry state when the image fails, ignoring errors of an older url', async () => {
    let n = 0
    const loadLink = vi.fn(() => Promise.resolve(`https://api.test/${++n}`))
    const wrapper = mountViewer({ versions: [v(1, 1, { contentType: 'image/png' })], loadLink })
    await flushPromises()
    const old = wrapper.find('img').element
    await wrapper.find('.doc-viewer__reload').trigger('click')
    await flushPromises()
    old.dispatchEvent(new Event('error'))
    wrapper.vm.onImageError('main', { target: old })
    await flushPromises()
    expect(wrapper.find('img').exists()).toBe(true)

    await wrapper.find('img').trigger('error')
    expect(wrapper.find('[role="alert"] button').exists()).toBe(true)
  })

  it('labels the real screen with name, version and date, and warns when the name differs', async () => {
    const screenshots = [{ ...shot(11, 'Other', '2026-12-09T03:00:00Z'), version: 3, contentType: 'image/png' }]
    const wrapper = mountViewer({ screenshots })
    await flushPromises()
    await wrapper.find('.doc-viewer__compare').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.doc-viewer__pane-label')[1].text()).toBe('common.doc.realScreen · Other · v3 · 09/12/2026')
    expect(wrapper.find('.doc-viewer__pane-note').text()).toBe('common.doc.differentName')
    expect(wrapper.find('.modal-stub img').exists()).toBe(true)

    await wrapper.setProps({ screenshots: [{ ...screenshots[0], title: 'Search' }] })
    expect(wrapper.find('.doc-viewer__pane-note').exists()).toBe(false)
  })

  it('can always reload the frame, asking for a new link', async () => {
    const wrapper = mountViewer({ versions: [v(1, 1)] })
    await flushPromises()
    await wrapper.find('.doc-viewer__reload').trigger('click')
    await flushPromises()
    expect(wrapper.props('loadLink').mock.calls.map((c) => c[0])).toEqual([1, 1])
    expect(wrapper.find('iframe').exists()).toBe(true)
  })

  it('shows an error with retry, and "expired" when an old link cannot be renewed', async () => {
    vi.useFakeTimers()
    const loadLink = vi.fn().mockResolvedValue(null)
    const wrapper = mountViewer({ versions: [v(1, 1)], loadLink })
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('common.doc.error')

    loadLink.mockResolvedValue('https://api.test/ok')
    await wrapper.find('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(wrapper.find('iframe').exists()).toBe(true)

    vi.advanceTimersByTime(5 * 60 * 1000)
    loadLink.mockResolvedValue(null)
    await wrapper.find('.doc-viewer__full').trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').text()).toContain('common.doc.expired')
  })

  it('compares with the screenshot of the same title first, else the newest one', async () => {
    const screenshots = [shot(10, 'Search', '2026-12-01'), shot(11, 'Other', '2026-12-09')]
    const wrapper = mountViewer({ screenshots })
    await flushPromises()
    await wrapper.find('.doc-viewer__compare').trigger('click')
    await flushPromises()
    expect(wrapper.props('loadLink')).toHaveBeenLastCalledWith(10)
    expect(wrapper.findAll('.modal-stub iframe')).toHaveLength(1)
    expect(wrapper.findAll('.modal-stub img')).toHaveLength(1)

    await wrapper.setProps({ screenshots: [screenshots[1]] })
    await wrapper.find('.doc-viewer__compare').trigger('click')
    await flushPromises()
    expect(wrapper.props('loadLink')).toHaveBeenLastCalledWith(11)
  })

  it('hides compare without screenshots, and approve once approved or for non-mock documents', async () => {
    const wrapper = mountViewer({ versions: [v(1, 1)] })
    await flushPromises()
    expect(wrapper.find('.doc-viewer__compare').exists()).toBe(false)
    await wrapper.find('.doc-viewer__approve').trigger('click')
    expect(wrapper.emitted('approve')[0][0].id).toBe(1)

    await wrapper.setProps({ versions: [v(1, 1, { approvedAt: '2026-12-19' })] })
    expect(wrapper.find('.doc-viewer__approve').exists()).toBe(false)
    await wrapper.setProps({ versions: [{ id: 5, kind: 'read', title: 'R', version: 1 }] })
    await flushPromises()
    expect(wrapper.find('.doc-viewer__approve').exists()).toBe(false)
  })
})
