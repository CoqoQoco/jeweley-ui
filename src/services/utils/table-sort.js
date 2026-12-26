// แปลง multiSortMeta ของ DataTable เป็นรูปแบบ sort ที่ API รับ
export const toApiSort = (multiSortMeta) =>
  (multiSortMeta || []).map((item) => ({
    field: item.field,
    dir: item.order === 1 ? 'asc' : 'desc'
  }))

// ต่อคีย์ไม่ซ้ำท้าย sort ให้ลำดับข้ามหน้านิ่ง (ข้ามคีย์ที่ผู้ใช้เลือกเรียงอยู่แล้ว)
export const withTieBreakers = (sort, tieBreakers) => [
  ...sort,
  ...tieBreakers.filter((key) => !sort.some((item) => item.field === key.field))
]
