export function wrapText(text, maxChars) {
  if (!text) return []
  const words = String(text).split(/\s+/)
  const lines = []
  let current = ''
  for (const word of words) {
    if (word.length === 0) continue
    if (word.length > maxChars) {
      if (current.length > 0) { lines.push(current); current = '' }
      for (let i = 0; i < word.length; i += maxChars) {
        lines.push(word.slice(i, i + maxChars))
      }
    } else if (current.length === 0) {
      current = word
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current.length > 0) lines.push(current)
  return lines
}

// ที่อยู่จาก master เป็น textarea: ตัดตามบรรทัดที่ผู้ใช้พิมพ์ก่อน แล้วค่อย wrap ตามความกว้าง (TK202611280003)
export function wrapAddressLines(text, maxChars, maxLines = Infinity) {
  if (!text) return []
  const lines = String(text).split(/\r?\n/).flatMap(part => wrapText(part, maxChars))
  return lines.slice(0, maxLines)
}

// calibrated from TK202611280013 photo, TH Sarabun New, counts spacing chars only;
// differs from vat's 12 because vat counts raw chars — must be confirmed on real K&P paper
export const VISUAL_CHARS_PER_INCH_AT_12PT = 10.5

const COMBINING_MARK = /[ัิ-ฺ็-๎]/

function isCombiningMark(ch) {
  return COMBINING_MARK.test(ch)
}

export function visualLength(text) {
  let n = 0
  for (const ch of String(text ?? '')) {
    if (!isCombiningMark(ch)) n++
  }
  return n
}

export function estimateTextWidthInch(text, fontSizePt) {
  return (visualLength(text) / VISUAL_CHARS_PER_INCH_AT_12PT) * (fontSizePt / 12)
}

function breakLongWord(word, maxVisualChars) {
  const parts = []
  let current = ''
  let count = 0
  for (const ch of word) {
    const mark = isCombiningMark(ch)
    if (!mark && count >= maxVisualChars) {
      parts.push(current)
      current = ''
      count = 0
    }
    current += ch
    if (!mark) count++
  }
  if (current) parts.push(current)
  return parts
}

function wrapByVisual(text, maxVisualChars) {
  const lines = []
  let current = ''
  for (const word of String(text).split(/\s+/)) {
    if (word.length === 0) continue
    if (visualLength(word) > maxVisualChars) {
      if (current) { lines.push(current); current = '' }
      const parts = breakLongWord(word, maxVisualChars)
      current = parts.pop() || ''
      lines.push(...parts)
    } else if (!current) {
      current = word
    } else if (visualLength(current) + 1 + visualLength(word) <= maxVisualChars) {
      current += ' ' + word
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

// word-wrap นับเฉพาะตัวที่กินที่ (ไม่นับสระบน/ล่าง/วรรณยุกต์) — ตัดคำยาวไม่ให้บรรทัดขึ้นต้นด้วยตัวผสม
export function wrapTextByVisualWidth(text, maxVisualChars, maxLines = Infinity) {
  if (!text) return []
  const lines = String(text).split(/\r?\n/).flatMap(part => wrapByVisual(part, maxVisualChars))
  return lines.slice(0, maxLines)
}
