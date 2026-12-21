// รวมรายการจาก server เข้ากับแถวในหน้า โดยไม่ทับค่าที่ผู้ใช้แก้แล้วแต่ยังไม่บันทึก (unitPrice/description/qty/parcelNo)
// ต้องมีทุก id ที่อยู่ใน DB เสมอ เพราะตอนบันทึก backend ลบแถวที่ id ไม่อยู่ใน payload

const renumber = (rows) => rows.map((row, idx) => ({ ...row, itemNo: idx + 1 }))

export function mergeAddedItems(localItems, serverItems) {
  const local = Array.isArray(localItems) ? localItems : []
  const seen = new Set(local.map((it) => it.id).filter((id) => id != null))
  const appended = []
  for (const it of serverItems || []) {
    if (it.id == null || seen.has(it.id)) continue
    seen.add(it.id)
    appended.push({ ...it })
  }
  return renumber([...local, ...appended])
}

export function mergeRemovedItems(localItems, removedIds) {
  const removed = new Set(removedIds || [])
  return renumber((localItems || []).filter((it) => !removed.has(it.id)))
}

const EDITABLE_FIELDS = ['unitPrice', 'description', 'qty', 'parcelNo']

// ย้อนกลับการเอาออก: แถวที่ AddItems เติมกลับมาอยู่ท้ายสุด — คืนค่าที่ผู้ใช้แก้ไว้แล้วย้ายกลับตำแหน่งเดิม
export function restoreRemovedRow(items, newId, removedRow, index) {
  const row = items.find((it) => it.id === newId)
  if (!row) return items
  const restored = { ...row }
  for (const field of EDITABLE_FIELDS) {
    if (removedRow[field] !== undefined) restored[field] = removedRow[field]
  }
  const rest = items.filter((it) => it.id !== newId)
  const at = Math.min(Math.max(index, 0), rest.length)
  rest.splice(at, 0, restored)
  return renumber(rest)
}
