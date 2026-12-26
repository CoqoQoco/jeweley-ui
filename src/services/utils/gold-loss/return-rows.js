import { purityKey } from './net-weight-by-metal.js'

export const SILVER_SIZE = 'Silver'

// ราคาตั้งต้นต่อกรัม ใช้เมื่อช่วงวันที่นั้นไม่มีงานขนาดดังกล่าวให้อ้างราคา — ลำดับ key คือลำดับแถวบนจอ
export const RETURN_DEFAULT_PRICES = {
  '9K': 1150,
  '14K': 1750,
  '18K': 2300,
  [SILVER_SIZE]: 40
}

export function toNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export function returnSizeOf(job) {
  if (purityKey(job.gold, job.goldSize) === 'SILVER') return SILVER_SIZE
  return job.goldSize || null
}

function jobPrice(jobs, size) {
  const job = jobs.find((j) => returnSizeOf(j) === size && toNumber(j.goldLossPrice ?? j.wages) > 0)
  return job ? toNumber(job.goldLossPrice ?? job.wages) : 0
}

// jobs = งานที่เลือกลงใบได้ (กำหนดว่ามีแถวขนาดพิเศษอะไร)
// rangeJobs = งาน gold loss ทั้งช่วงวันที่ รวมที่ออกใบแล้วหรือถูกตัวกรองซ่อน ใช้หาราคาและตัดสินป้ายเท่านั้น
// edits = ค่าที่ผู้ใช้แก้เอง { [goldSize]: { weight?, pricePerGram?, countInCalc? } } เก็บเป็นค่าดิบของช่องกรอก
export function buildReturnRows(jobs, edits = {}, rangeJobs = []) {
  const sizes = new Set(Object.keys(RETURN_DEFAULT_PRICES))
  for (const job of jobs) {
    const size = returnSizeOf(job)
    if (size) sizes.add(size)
  }

  return [...sizes].map((goldSize) => {
    const fromJob = jobPrice(jobs, goldSize) || jobPrice(rangeJobs, goldSize)
    const fallback = RETURN_DEFAULT_PRICES[goldSize]
    const edit = edits[goldSize]

    // ที่มาของราคาเมื่อระบบใช้ค่าตั้งต้นเติมให้ — ผู้ใช้แก้หรือล้างราคาแล้วไม่ถือว่าระบบเติมอีก
    let priceNote = null
    if (!fromJob && fallback && edit?.pricePerGram === undefined) {
      priceNote = [...jobs, ...rangeJobs].some((j) => returnSizeOf(j) === goldSize) ? 'noPrice' : 'noJob'
    }

    return {
      goldSize,
      weight: 0,
      pricePerGram: fromJob || fallback || '',
      countInCalc: true,
      priceNote,
      ...edit
    }
  })
}

const SUMMARY_ORDER = Object.keys(RETURN_DEFAULT_PRICES).map((size) => purityKey(null, size))

export function sortByReturnOrder(summaries) {
  const rank = (row) => {
    const index = SUMMARY_ORDER.indexOf(row.goldType)
    return index === -1 ? SUMMARY_ORDER.length : index
  }
  return [...summaries].sort((a, b) => rank(a) - rank(b))
}

export function returnAmount(row) {
  return toNumber(row.weight) * toNumber(row.pricePerGram)
}

export function activeReturnRows(rows, selectedJobs) {
  const sizes = new Set(selectedJobs.map(returnSizeOf))
  return rows.filter((row) => toNumber(row.weight) !== 0 || sizes.has(row.goldSize))
}

export function negativeSizes(rows) {
  return rows.filter((row) => toNumber(row.weight) < 0 || toNumber(row.pricePerGram) < 0).map((row) => row.goldSize)
}

export function unpricedSizes(rows) {
  return rows
    .filter((row) => row.countInCalc !== false && toNumber(row.weight) > 0 && !(toNumber(row.pricePerGram) > 0))
    .map((row) => row.goldSize)
}

// ช่องที่บันทึกไม่ได้ เรียงตามลำดับแถว/ช่องบนจอ
export function invalidReturnFields(rows) {
  const unpriced = new Set(unpricedSizes(rows))
  return rows.flatMap(({ goldSize, weight, pricePerGram }) => {
    const fields = []
    if (toNumber(weight) < 0) fields.push({ goldSize, field: 'weight' })
    if (toNumber(pricePerGram) < 0 || unpriced.has(goldSize)) fields.push({ goldSize, field: 'pricePerGram' })
    return fields
  })
}
