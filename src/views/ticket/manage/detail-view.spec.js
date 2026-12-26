import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
import PrimeVue from 'primevue/config'

import DetailView from './detail-view.vue'
import { useTicketStore } from '@/stores/modules/api/ticket-store.js'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn(), get: vi.fn() } } }))
const confirm = vi.hoisted(() => ({ calls: [], auto: true }))
vi.mock('@/composables/useConfirmSubmit.js', () => ({
  confirmThenSubmit: (message, title, fn) => {
    confirm.calls.push({ message, fn })
    if (confirm.auto) fn()
  }
}))
vi.mock('@/services/alert/sweetAlerts.js', () => ({ success: vi.fn(), warning: vi.fn() }))

const ticket = {
  id: 1,
  ticketNo: 'TK202612180099',
  statusId: 3,
  devAnalysis: 'intro\n\n## Report',
  comments: [
    { id: 1, type: 'analysis', authorRole: 'dev', message: 'why', createDate: '2026-12-18T07:00:00Z' },
    { id: 2, type: 'change', authorRole: 'system', message: 'open to done', createDate: '2026-12-19T09:00:00Z' },
    { id: 3, type: 'response', authorRole: 'dev', message: 'reply', createDate: '2026-12-19T09:00:00Z' }
  ],
  logs: [
    { id: 4, action: 'dev', oldValue: 'old report', createDate: '2026-12-19T08:00:00Z' },
    { id: 5, action: 'dev', oldValue: null, createDate: '2026-12-19T08:00:00Z' },
    { id: 7, action: 'dev', createDate: '2026-12-19T08:00:00Z' },
    { id: 6, action: 'status', oldValue: '1', createDate: '2026-12-19T08:00:00Z' }
  ]
}

const route = reactive({ params: { id: '1' } })

async function mountDetail({ docs = null, backlinks = null } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useTicketStore()
  store.searchTickets = vi.fn(async ({ ticketId }) => ({ data: [{ ...ticket, id: ticketId }] }))
  store.markTicketAsRead = vi.fn()
  store.fetchDocs = vi.fn().mockResolvedValue(docs)
  store.fetchBacklinks = vi.fn().mockResolvedValue(backlinks)
  store.fetchTicketSummaries = vi.fn().mockResolvedValue([])
  store.addTicketComment = vi.fn().mockResolvedValue('success')

  const wrapper = mount(DetailView, {
    global: {
      plugins: [pinia, PrimeVue],
      mocks: { $t: (k) => k, $route: route },
      stubs: {
        PageHeaderGeneric: true,
        DropdownGeneric: true,
        ImagePreview: true,
        DocViewerGeneric: true,
        pageTitle: true,
        InfoTipGeneric: true,
        'router-link': { template: '<a><slot /></a>' }
      }
    }
  })
  await flushPromises()
  return { wrapper, store }
}

describe('TicketManageDetailView', () => {
  beforeEach(() => {
    route.params.id = '1'
    confirm.calls = []
    confirm.auto = true
  })

  it('keeps working when the document and backlink APIs fail', async () => {
    const { wrapper } = await mountDetail()
    expect(wrapper.text()).toContain('TK202612180099')
    expect(wrapper.find('h2').text()).toBe('Report')
    expect(wrapper.find('.backlinks-panel').exists()).toBe(false)
    expect(wrapper.vm.tabs[1].label).toBe('view.ticket.detailTab.docs')
    wrapper.vm.activeTab = 'docs'
    await flushPromises()
    expect(wrapper.text()).toContain('view.ticket.doc.unavailable')
    expect(wrapper.find('.upload-row').exists()).toBe(false)
  })

  it('merges analysis, change and edited reports in history, newest first', async () => {
    const { wrapper } = await mountDetail()
    expect(wrapper.vm.historyEntries.map((e) => e.key)).toEqual(['comment-2', 'log-4', 'comment-1'])
    expect(wrapper.vm.historyEntries[0].badge).toBeNull()
    expect(wrapper.vm.historyEntries[1].deletable).toBe(false)
  })

  it('posts the note with the chosen type', async () => {
    const { wrapper, store } = await mountDetail()
    await wrapper.vm.onPostNote('a')
    wrapper.vm.noteType = 'change'
    await wrapper.vm.onPostNote('b')
    expect(store.addTicketComment.mock.calls).toEqual([
      [1, 'analysis', 'a'],
      [1, 'change', 'b']
    ])
  })

  it('groups documents by title (screenshots apart) and opens the embedded one in the documents tab', async () => {
    const docs = [
      { id: 3, kind: 'mock', title: 'A', version: 2 },
      { id: 2, kind: 'screenshot', title: 'A', version: 3 },
      { id: 1, kind: 'mock', title: 'A', version: 1 }
    ]
    const backlinks = [{ id: 9, ticketNo: 'TK202612200098', title: 'next', statusId: 1 }]
    const { wrapper } = await mountDetail({ docs, backlinks })
    expect(wrapper.vm.docCards.map((d) => d.id)).toEqual([3, 2])
    expect(wrapper.find('.backlinks-panel').text()).toContain('TK202612200098')
    wrapper.vm.onOpenDoc(docs[1])
    expect(wrapper.vm.activeTab).toBe('docs')
    expect(wrapper.vm.selectedVersions.map((d) => d.id)).toEqual([2])
    wrapper.vm.onOpenDoc(docs[0])
    expect(wrapper.vm.selectedVersions.map((d) => d.id)).toEqual([3, 1])
  })

  it('reloads and resets when the route id changes', async () => {
    const { wrapper, store } = await mountDetail()
    wrapper.vm.activeTab = 'history'
    route.params.id = '2'
    await flushPromises()
    expect(store.searchTickets).toHaveBeenLastCalledWith(expect.objectContaining({ ticketId: 2 }))
    expect(store.fetchDocs).toHaveBeenLastCalledWith(2)
    expect(wrapper.vm.activeTab).toBe('report')
    expect(wrapper.vm.ticket.id).toBe(2)
  })

  it('asks for a title before opening the file picker', async () => {
    const { wrapper } = await mountDetail({ docs: [] })
    wrapper.vm.onPickFile()
    expect(wrapper.vm.uploadError).toBe('view.ticket.doc.nameRequired')
  })

  it('escapes the document title before it reaches the confirm dialog', async () => {
    confirm.auto = false
    const { wrapper } = await mountDetail({ docs: [] })
    wrapper.vm.onApproveDoc({ id: 4, version: 1, title: '<img src=x onerror=alert(1)>' })
    expect(confirm.calls[0].message).toBe('&lt;img src=x onerror=alert(1)&gt; v1')
  })

  it('keeps the ticket, status and document chosen before the confirm when the route changes', async () => {
    confirm.auto = false
    const { wrapper, store } = await mountDetail({ docs: [] })
    store.updateStatus = vi.fn().mockResolvedValue('success')
    store.approveDoc = vi.fn().mockResolvedValue('success')
    wrapper.vm.editStatus = 4
    wrapper.vm.onUpdateStatus()
    wrapper.vm.onApproveDoc({ id: 8, version: 1, title: 'A' })

    route.params.id = '2'
    await flushPromises()
    wrapper.vm.editStatus = 1
    store.searchTickets.mockClear()
    store.fetchDocs.mockClear()
    for (const call of confirm.calls) await call.fn()

    expect(store.updateStatus).toHaveBeenCalledWith(1, 4)
    expect(store.approveDoc).toHaveBeenCalledWith(8)
    expect(store.searchTickets).not.toHaveBeenCalled()
    expect(store.fetchDocs).not.toHaveBeenCalled()
  })

  it('does not touch the next ticket when an upload finishes after switching', async () => {
    const { wrapper, store } = await mountDetail({ docs: [] })
    let finish
    store.uploadDoc = vi.fn(() => new Promise((resolve) => (finish = resolve)))
    wrapper.vm.upload.title = 'A'
    wrapper.vm.activeTab = 'docs'
    await flushPromises()
    await wrapper.find('.upload-btn').trigger('click')
    const file = new File(['x'], 'a.html', { type: 'text/html' })
    const done = wrapper.vm.onFileSelected({ target: { files: [file], value: 'a' } })

    route.params.id = '2'
    await flushPromises()
    wrapper.vm.upload.title = 'typing on ticket 2'
    store.fetchDocs.mockClear()
    finish({ id: 1, version: 1 })
    await done

    expect(store.uploadDoc.mock.calls[0][0].get('TicketId')).toBe('1')
    expect(wrapper.vm.upload.title).toBe('typing on ticket 2')
    expect(store.fetchDocs).not.toHaveBeenCalled()
  })

  it('focuses the selected card after opening a document from the report', async () => {
    const docs = [{ id: 3, kind: 'mock', title: 'A', version: 1 }]
    const { wrapper } = await mountDetail({ docs })
    const scroll = vi.fn()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    HTMLElement.prototype.scrollIntoView = scroll
    await wrapper.vm.onOpenDoc(docs[0])
    expect(scroll).toHaveBeenCalled()
    expect(focus.mock.contexts.at(-1).classList.contains('doc-card')).toBe(true)
    focus.mockRestore()
  })

  it('focuses the name input when attaching without a title', async () => {
    const { wrapper } = await mountDetail({ docs: [] })
    wrapper.vm.activeTab = 'docs'
    await flushPromises()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    await wrapper.find('.upload-btn').trigger('click')
    expect(focus.mock.contexts.at(-1).getAttribute('maxlength')).toBe('200')
    focus.mockRestore()
  })

  it('returns to analysis after a change note is sent, and keeps type and text when it fails', async () => {
    const { wrapper, store } = await mountDetail()
    wrapper.vm.activeTab = 'history'
    await flushPromises()
    const thread = wrapper.vm.$refs.historyThread
    wrapper.vm.noteType = 'change'
    thread.draft = 'fixed it'

    store.addTicketComment.mockResolvedValueOnce(undefined)
    thread.onPost()
    await flushPromises()
    expect(wrapper.vm.noteType).toBe('change')
    expect(thread.draft).toBe('fixed it')

    thread.onPost()
    await flushPromises()
    expect(wrapper.vm.noteType).toBe('analysis')
    expect(thread.draft).toBe('')
  })

  it('links ticket numbers in the previous report too', async () => {
    const { wrapper } = await mountDetail()
    wrapper.vm.activeTab = 'history'
    wrapper.vm.openedReports = ['log-4']
    await flushPromises()
    const view = wrapper.findAllComponents({ name: 'MarkdownViewGeneric' }).find((c) => c.props('text') === 'old report')
    expect(view.props('loadSummaries')).toBeTypeOf('function')
    expect(view.props('summaryRoute')({ id: 9 })).toEqual({ name: 'ticket-manage-detail', params: { id: 9 } })
  })
})
