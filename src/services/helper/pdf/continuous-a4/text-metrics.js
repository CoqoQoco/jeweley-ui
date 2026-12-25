import { ASCENT, BLOCKS } from './thsarabun-metrics.js'

const FALLBACK = { width: 600, top: 800, bottom: 250 }
const COMBINING_MARK = /[ัิ-ฺ็-๎]/

const glyph = (ch, bold) => {
  const code = ch.codePointAt(0)
  const block = BLOCKS.find((b) => code >= b.from && code < b.from + b.normal.length)
  if (!block) return FALLBACK
  const i = code - block.from
  return {
    width: (bold ? block.bold : block.normal)[i],
    top: block.top[i],
    bottom: block.bottom[i]
  }
}

export const ASCENT_EM = ASCENT / 1000

export const textWidth = (text, size, bold) => {
  let units = 0
  for (const ch of text) units += glyph(ch, bold).width
  return (units / 1000) * size
}

export const inkExtent = (text) => {
  let top = 0
  let bottom = 0
  for (const ch of text) {
    const g = glyph(ch, false)
    top = Math.max(top, g.top)
    bottom = Math.max(bottom, g.bottom)
  }
  return { top: top / 1000, bottom: bottom / 1000 }
}

export const wrapToWidth = (text, size, bold, maxWidth) => {
  const fits = (s) => textWidth(s, size, bold) <= maxWidth
  const lines = []
  let current = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const joined = current ? `${current} ${word}` : word
    if (fits(joined)) {
      current = joined
      continue
    }
    if (current) lines.push(current)
    current = ''
    for (const ch of word) {
      if (current && !COMBINING_MARK.test(ch) && !fits(current + ch)) {
        lines.push(current)
        current = ''
      }
      current += ch
    }
  }
  if (current) lines.push(current)
  return lines
}
