import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'

import DataTableWithPaging from './DataTableWithPaging.vue'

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
