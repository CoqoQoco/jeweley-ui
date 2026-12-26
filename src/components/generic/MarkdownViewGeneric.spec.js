import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PrimeVue from 'primevue/config'

import MarkdownViewGeneric from './MarkdownViewGeneric.vue'
import { stripMarkdown, MARKDOWN_SANITIZE_CONFIG } from '@/services/utils/markdown.js'

const $router = { resolve: ({ params }) => ({ href: `/ticket-manage/${params.id}` }), push: vi.fn() }
const summaryRoute = (s) => ({ params: { id: s.id } })

const mountView = (props) =>
  mount(MarkdownViewGeneric, {
    props: { summaryRoute, ...props },
    global: { plugins: [PrimeVue], mocks: { $t: (k, p) => (p ? `${k} ${p.name}` : k), $router } }
  })

describe('MarkdownViewGeneric', () => {
  it('renders markdown, frontmatter chips and callouts', () => {
    const wrapper = mountView({
      text: '---\ncommit: ui abc\n---\n> [!warning] refresh once\n\nintro\n\n## Head\n\n| a | b |\n|---|---|\n| 1 | 2 |'
    })
    expect(wrapper.find('.markdown-view__prop').text()).toBe('commit: ui abc')
    expect(wrapper.find('.markdown-view__callout.is-warning').text()).toBe('refresh once')
    expect(wrapper.find('h2').text()).toBe('Head')
    expect(wrapper.findAll('td')).toHaveLength(2)
  })

  it('keeps plain text readable: line breaks stay and raw HTML is shown as text', () => {
    const wrapper = mountView({ text: 'line one\nline two <input> here\n\n<script>alert(1)</script>' })
    expect(wrapper.find('br').exists()).toBe(true)
    expect(wrapper.text()).toContain('<input> here')
    expect(wrapper.text()).toContain('<script>alert(1)</script>')
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.find('input').exists()).toBe(false)
  })

  // ผลการ sanitize จริงตรวจใน e2e/ticket-docs.spec.js — DOMPurify บน happy-dom เชื่อถือไม่ได้
  it('sanitizer whitelist has no script, style, iframe, img or event attributes', () => {
    const { ALLOWED_TAGS, ALLOWED_ATTR } = MARKDOWN_SANITIZE_CONFIG
    for (const tag of ['script', 'style', 'iframe', 'img', 'form']) expect(ALLOWED_TAGS).not.toContain(tag)
    expect(ALLOWED_ATTR.filter((attr) => attr.startsWith('on') || attr === 'style')).toEqual([])
  })

  it('links ticket numbers with one summary request, leaving unknown and code text alone', async () => {
    const loadSummaries = vi.fn().mockResolvedValue([{ id: 7, ticketNo: 'TK202611200096', title: 't' }])
    const text = 'see TK202611200096 and TK202611200097 `TK202611200098`'
    const wrapper = mountView({ text, loadSummaries })
    await flushPromises()
    expect(loadSummaries).toHaveBeenCalledTimes(1)
    expect(loadSummaries.mock.calls[0][0]).toHaveLength(3)
    expect(wrapper.findAll('a.ticket-link').map((a) => a.text())).toEqual(['TK202611200096'])

    expect(wrapper.find('a.ticket-link').attributes('href')).toBe('/ticket-manage/7')

    // cache อยู่กับ instance: เปิดใหม่ต้องถามใหม่ (ผู้ใช้อาจเปลี่ยนคน)
    mountView({ text, loadSummaries })
    await flushPromises()
    expect(loadSummaries).toHaveBeenCalledTimes(2)
  })

  it('shows ticket numbers as plain text when the summary fails', async () => {
    const wrapper = mountView({ text: 'see TK202611200096', loadSummaries: vi.fn().mockResolvedValue(null) })
    await flushPromises()
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toContain('TK202611200096')
  })

  it('names unresolved embeds as text only, also inline and without docs, leaving code alone', () => {
    const wrapper = mountView({ text: 'see ![[<img src=x>]] here `![[Code]]`' })
    expect(wrapper.text()).toContain('common.doc.embed <img src=x>')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('code').text()).toBe('![[Code]]')
  })

  it('keeps checklist marks as text', () => {
    const wrapper = mountView({ text: 'todo\n\n- [ ] open\n- [x] done' })
    expect(wrapper.findAll('li').map((li) => li.text())).toEqual(['[ ] open', '[x] done'])
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('turns ![[title]] into a card of the latest version and emits open-doc', async () => {
    const docs = [
      { id: 1, kind: 'mock', title: 'Search', version: 1 },
      { id: 2, kind: 'mock', title: 'Search', version: 2 }
    ]
    const wrapper = mountView({ text: '![[Search]]\n\n![[Missing]]', docs })
    await wrapper.find('.doc-card').trigger('click')
    expect(wrapper.emitted('open-doc')[0][0].id).toBe(2)
    expect(wrapper.text()).toContain('common.doc.embed Missing')
    expect(wrapper.text()).not.toContain('![[Missing]]')
  })

  it('stripMarkdown gives a single readable line', () => {
    expect(stripMarkdown('---\nsql: none\n---\n## Head\n- **bold** `code` [link](http://a) ![[Doc]]\n|a|b|\n|---|---|')).toBe(
      'Head bold code link Doc a b'
    )
  })
})
