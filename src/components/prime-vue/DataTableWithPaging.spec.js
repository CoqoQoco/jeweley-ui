import { describe, it, expect, afterEach } from 'vitest'
import { mount, flushPromises, enableAutoUnmount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'

import DataTableWithPaging from './DataTableWithPaging.vue'

enableAutoUnmount(afterEach)

const items = ['c', 'a', 'e', 'b', 'd'].map((name, i) => ({ id: i, name }))
const columns = [{ field: 'name', header: 'Name' }]

const mountTable = (attrs = {}) =>
  mount(DataTableWithPaging, {
    props: { items, columns, perPage: 2, totalRecords: items.length },
    attrs,
    global: { plugins: [PrimeVue], mocks: { $t: (k) => k } }
  })

const rows = (w) => w.findAll('.p-datatable-tbody tr td').map((td) => td.text())
const header = (w) => w.find('th[data-p-sortable-column="true"] .p-column-header-content')
const nextPage = (w) => w.find('.p-paginator-next').trigger('click')

describe('DataTableWithPaging lazy', () => {
  it('lazy=false เรียงและตัดหน้าเองในเครื่อง', async () => {
    const w = mountTable({ lazy: false })
    expect(rows(w)).toEqual(['c', 'a'])
    await header(w).trigger('click')
    expect(rows(w)).toEqual(['a', 'b'])
    await nextPage(w)
    expect(rows(w)).toEqual(['c', 'd'])
  })

  it('ค่าเริ่มเดิม (lazy) ไม่เรียงและไม่เลื่อนแถวเอง แค่ส่ง event ให้ parent', async () => {
    const w = mountTable()
    await header(w).trigger('click')
    expect(rows(w)).toEqual(['c', 'a'])
    expect(w.emitted('sort')[0][0].multiSortMeta).toEqual([{ field: 'name', order: 1 }])
    await nextPage(w)
    expect(rows(w)).toEqual(['c', 'a'])
    expect(w.emitted('page')[0][0]).toEqual({ first: 2, rows: 2 })
  })

  it('first จาก parent คุมหน้าได้ และส่ง update:first กลับ', async () => {
    const seen = []
    const w = mountTable({ lazy: false, first: 0, 'onUpdate:first': (v) => seen.push(v) })
    await nextPage(w)
    expect(seen.at(-1)).toBe(2)
  })
})

const activePage = (w) => w.find('.p-paginator-page.p-highlight').text()

// หน้า 2 → เรียง → หน้า 2 → เรียงอีกครั้ง ทั้ง event และแถบแบ่งหน้าต้องกลับหน้า 1 ทุกรอบ
const sortTwiceFromPage2 = async (w) => {
  for (const round of [0, 1]) {
    await nextPage(w)
    await flushPromises()
    expect(activePage(w)).toBe('2')
    await header(w).trigger('click')
    await flushPromises()
    expect(w.emitted('sort')[round][0].first).toBe(0)
    expect(activePage(w)).toBe('1')
  }
}

describe('DataTableWithPaging เรียงแล้วกลับหน้า 1', () => {
  it('lazy', async () => {
    await sortTwiceFromPage2(mountTable())
  })

  it('lazy=false กลับมาแสดงแถวแรกของชุดที่เรียงแล้ว', async () => {
    const w = mountTable({ lazy: false })
    await sortTwiceFromPage2(w)
    expect(rows(w)).toEqual(['e', 'd'])
  })

  it('parent ส่ง :first และอัปเดตเองตอน page / sort', async () => {
    let w
    const sync = (e) => w.setProps({ first: e.first })
    w = mountTable({ first: 0, onPage: sync, onSort: sync })
    await sortTwiceFromPage2(w)
  })

  it('parent ใช้ v-model:first ได้ 0 หลังเรียง', async () => {
    let w
    const seen = []
    w = mountTable({
      lazy: false,
      first: 0,
      'onUpdate:first': (v) => {
        seen.push(v)
        w.setProps({ first: v })
      }
    })
    await sortTwiceFromPage2(w)
    expect(seen).toEqual([2, 0, 2, 0])
  })

  it('parent ตั้ง first = 0 ตอนค้นหาใหม่ แถบแบ่งหน้ากลับหน้า 1', async () => {
    let w
    w = mountTable({ first: 0, onPage: (e) => w.setProps({ first: e.first }) })
    await nextPage(w)
    await flushPromises()
    await nextPage(w)
    await flushPromises()
    expect(activePage(w)).toBe('3')
    await w.setProps({ first: 0 })
    expect(activePage(w)).toBe('1')
  })
})
