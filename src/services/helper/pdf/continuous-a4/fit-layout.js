import { ASCENT_EM, textWidth, inkExtent, wrapToWidth } from './text-metrics.js'

export const A4_WIDTH_PT = 595.28
export const A4_HEIGHT_PT = 841.89
export const MARGIN_PT = 24
export const NOTE_AREA_PT = 28

const PT_PER_INCH = 72
const DEFAULT_RIGHT_WIDTH_IN = 0.9
const FONT_BOX_EM = 1.33
const TARGET_ITEM_PT = 9.2
const MAX_BOOST = 1.5
const MAX_SCALE = 1.3
const MIN_PT = 6
const MIN_COLUMN_PT = 8.5
const MIN_SINGLE_PT = 7
const MIN_ONE_LINE_PT = 7.5
const OVERFLOW_RESERVE_PT = 48
const SIDE_BY_SIDE_PT = 72
const MIN_ROOM_PT = 10
const MAX_LEFT_EXTENT_IN = 2
const GAP_PT = 1.5
const NUDGE_REACH_PT = 0.1 * PT_PER_INCH
const MAX_PASSES = 12

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const rowKey = (y) => Math.round(y * 200)

const readPaper = (paper) => ({
  width: (Number(paper?.widthHundredthInch) || 900) / 100,
  height: (Number(paper?.heightHundredthInch) || 1100) / 100
})

const readCells = (pages) =>
  pages.flatMap((primitives, page) =>
    primitives
      .map((p) => {
        const right = p.align === 'right'
        const x = Number(p.x) || 0
        return {
          page,
          text: String(p.text ?? '').replace(/\r?\n/g, ' '),
          bold: !!p.bold,
          right,
          anchor: right ? x + (Number(p.width) || DEFAULT_RIGHT_WIDTH_IN) : x,
          y: Number(p.y) || 0,
          fontSize: Number(p.fontSize) || 10
        }
      })
      .filter((c) => c.text.trim() !== '')
  )

const resolveScale = (cells, paper) => {
  const availableW = A4_WIDTH_PT - 2 * MARGIN_PT
  const availableH = A4_HEIGHT_PT - NOTE_AREA_PT - 2 * MARGIN_PT
  const minScale = Math.min(
    availableW / (paper.width * PT_PER_INCH),
    availableH / (paper.height * PT_PER_INCH)
  )

  const box = { left: paper.width, right: 0, top: paper.height, bottom: 0 }
  for (const c of cells) {
    const width = textWidth(c.text, c.fontSize, c.bold) / PT_PER_INCH
    const left = c.right ? c.anchor - width : c.anchor
    const right = c.right ? c.anchor : c.anchor + Math.min(width, MAX_LEFT_EXTENT_IN)
    box.left = Math.min(box.left, clamp(left, 0, paper.width))
    box.right = Math.max(box.right, clamp(right, 0, paper.width))
    box.top = Math.min(box.top, clamp(c.y, 0, paper.height))
    box.bottom = Math.max(
      box.bottom,
      clamp(c.y + (c.fontSize * FONT_BOX_EM) / PT_PER_INCH, 0, paper.height)
    )
  }
  if (!cells.length)
    Object.assign(box, { left: 0, right: paper.width, top: 0, bottom: paper.height })

  const width = Math.max(box.right - box.left, 0.1) * PT_PER_INCH
  const height = Math.max(box.bottom - box.top, 0.1) * PT_PER_INCH
  const fitHeight = (availableH - OVERFLOW_RESERVE_PT) / height
  const scale = clamp(Math.min(availableW / width, fitHeight), minScale, MAX_SCALE)

  return {
    scale,
    offsetX: (A4_WIDTH_PT - width * scale) / 2 - box.left * PT_PER_INCH * scale,
    offsetY: MARGIN_PT - box.top * PT_PER_INCH * scale,
    bottom: MARGIN_PT + height * scale
  }
}

// item rows share one size per column on every page; every other text is fitted on its own
const assignKeys = (cells, itemFontSize, itemRows) => {
  const inItemRow = (y) => {
    const row = (y - itemRows.y) / itemRows.rowHeight
    return Math.abs(row - Math.round(row)) < 0.05 && row > -0.5 && row < itemRows.count - 0.5
  }
  cells.forEach((c, index) => {
    c.column = !!itemRows && c.fontSize === itemFontSize && inItemRow(c.y)
    c.key = c.column ? `col|${c.right}|${c.anchor.toFixed(3)}` : `one|${index}`
  })
}

// a left column starting on (or just before) a right column's edge moves past it
const nudgeLeftColumns = (cells) => {
  const shift = new Map()
  for (const l of cells.filter((c) => !c.right)) {
    for (const r of cells) {
      if (!r.right || r.page !== l.page || rowKey(r.y) !== rowKey(l.y)) continue
      if (l.ax < r.ax + GAP_PT && l.ax > r.ax - NUDGE_REACH_PT) {
        shift.set(l.key, Math.max(shift.get(l.key) || 0, r.ax + GAP_PT - l.ax))
      }
    }
  }
  for (const c of cells) if (!c.right) c.ax += shift.get(c.key) || 0
}

const floorOf = (c) => Math.min(c.column ? MIN_COLUMN_PT : MIN_PT, c.size)
const floor2 = (v) => Math.floor(v * 100) / 100

// room of a left-aligned cell up to its nearest right-hand neighbour on the row
const roomOf = (c, cells, sizeOf) =>
  cells.reduce(
    (room, o) => {
      if (o === c || o.page !== c.page || rowKey(o.y) !== rowKey(c.y) || o.ax <= c.ax) return room
      const start = o.right ? o.ax - textWidth(o.text, sizeOf(o), o.bold) : o.ax
      return Math.min(room, start - c.ax - GAP_PT)
    },
    A4_WIDTH_PT - MARGIN_PT - c.ax
  )

const isLongCell = (c, cells) => {
  if (!c.column || c.right) return false
  const room = roomOf(c, cells, (o) => o.size)
  return room >= MIN_ROOM_PT && textWidth(c.text, floorOf(c), c.bold) > room
}

const fitSizes = (cells, long) => {
  const factor = new Map()
  const sizeOf = (c) => Math.max(floorOf(c), c.size * (factor.get(c.key) ?? 1))
  const widthOf = (c) => c.emWidth * sizeOf(c)
  const startOf = (c) => (c.right ? c.ax - widthOf(c) : c.ax)

  for (let pass = 0; pass < MAX_PASSES; pass++) {
    const shrink = new Map()
    const need = (c, f) => {
      if (f < 0.999) shrink.set(c.key, Math.min(shrink.get(c.key) ?? 1, Math.max(f, 0.1)))
    }

    cells.forEach((a, i) => {
      // long cells are laid out later, but their start still bounds what runs into them
      const edge = a.right ? a.ax - MARGIN_PT : roomOf(a, long, (o) => o.size)
      need(a, edge / widthOf(a))

      for (let j = i + 1; j < cells.length; j++) {
        const b = cells[j]
        if (a.page !== b.page) continue

        const sameRow = rowKey(a.y) === rowKey(b.y)
        // rows further apart than both font sizes can never touch
        if (!sameRow && Math.abs(a.baseline - b.baseline) > a.size + b.size) continue
        const [upper, lower] = a.y < b.y ? [a, b] : [b, a]
        const ink = upper.ink.bottom * sizeOf(upper) + lower.ink.top * sizeOf(lower)
        const height = lower.baseline - upper.baseline
        if (!sameRow) {
          const apart =
            startOf(a) >= startOf(b) + widthOf(b) || startOf(b) >= startOf(a) + widthOf(a)
          if (apart || height >= ink) continue
        }
        const minSpace = sameRow ? 0 : SIDE_BY_SIDE_PT

        // side by side: only the text running into its neighbour shrinks
        if (a.right === b.right) {
          const [first, second] = a.ax <= b.ax ? [a, b] : [b, a]
          const space = second.ax - first.ax - GAP_PT
          const target = first.right ? second : first
          if (space > minSpace) {
            need(target, space / widthOf(target))
            continue
          }
        } else {
          const [l, r] = a.right ? [b, a] : [a, b]
          const space = r.ax - l.ax - GAP_PT
          const left = space - widthOf(r)
          if (sameRow ? space > 0 : left > minSpace) {
            if (widthOf(l) <= left) continue
            need(l, left / widthOf(l))
            if (sizeOf(l) <= floorOf(l)) need(r, (space - widthOf(l)) / widthOf(r))
            continue
          }
        }

        if (!sameRow) {
          need(upper, height / ink)
          need(lower, height / ink)
        }
      }
    })

    let changed = false
    for (const [key, f] of shrink) {
      const next = (factor.get(key) ?? 1) * f
      // once every cell of the key sits on its floor, shrinking further changes nothing
      if (cells.some((c) => c.key === key && c.size * next > floorOf(c) - 0.01)) changed = true
      factor.set(key, next)
    }
    if (!changed) break
  }

  for (const c of cells) c.fitted = floor2(sizeOf(c))
}

// a text too long for its column is shrunk alone, or set on two lines inside its row; null if neither fits
const layoutLongCell = (c, neighbours, pitch) => {
  const room = roomOf(c, neighbours, (o) => o.fitted)
  const single = Math.min(c.size, (room / textWidth(c.text, c.size, c.bold)) * c.size)
  const oneLine = single >= MIN_PT ? [{ ...c, fitted: floor2(single) }] : null
  if (single >= MIN_ONE_LINE_PT) return oneLine

  const { top, bottom } = c.ink
  const heightCap = (pitch - 2 * GAP_PT) / (2 * (top + bottom))
  if (heightCap < MIN_PT) return oneLine

  let size = Math.min(floorOf(c), heightCap)
  let lines = wrapToWidth(c.text, size, c.bold, room)
  while (lines.length > 2 && size > MIN_PT) {
    size = Math.max(MIN_PT, size - 0.25)
    lines = wrapToWidth(c.text, size, c.bold, room)
  }
  if (lines.length !== 2 || size <= single) return oneLine

  const middle = c.baseline - ((top - bottom) / 2) * floorOf(c)
  return lines.map((text, i) => ({
    ...c,
    text,
    split: true,
    fitted: floor2(size),
    baseline: i ? middle + GAP_PT / 2 + top * size : middle - GAP_PT / 2 - bottom * size
  }))
}

const itemNumber = (c, itemRows) =>
  c.page * itemRows.count + Math.round((c.y - itemRows.y) / itemRows.rowHeight) + 1

export const layoutModel = (model) => {
  const paper = readPaper(model?.paper)
  const pages = model?.pages?.length ? model.pages : [[]]
  const cells = readCells(pages)
  const fit = resolveScale(cells, paper)

  const itemFontSize = Number(model?.itemFontSize) || 0
  const boost = itemFontSize ? clamp(TARGET_ITEM_PT / (itemFontSize * fit.scale), 1, MAX_BOOST) : 1
  const itemPt = (itemFontSize || 10) * fit.scale * boost
  const toY = (y) => fit.offsetY + y * PT_PER_INCH * fit.scale

  const itemRows = model?.itemRows
  assignKeys(cells, itemFontSize, itemRows)
  for (const c of cells) {
    c.size = c.fontSize * fit.scale * boost
    c.ax = fit.offsetX + c.anchor * PT_PER_INCH * fit.scale
    c.baseline = toY(c.y) + ASCENT_EM * itemPt
    c.ink = inkExtent(c.text)
    c.emWidth = textWidth(c.text, 1, c.bold)
  }
  nudgeLeftColumns(cells)

  const long = cells.filter((c) => isLongCell(c, cells))
  let placed = cells.filter((c) => !long.includes(c))
  const overflow = []
  for (;;) {
    fitSizes(placed, long)
    const tooSmall = placed.filter((c) => !c.column && !c.right && c.fitted < MIN_SINGLE_PT)
    if (!tooSmall.length) break
    // one at a time, widest first: its neighbours usually fit again once it is gone
    const widest = tooSmall.reduce((a, b) =>
      textWidth(a.text, a.size, a.bold) >= textWidth(b.text, b.size, b.bold) ? a : b
    )
    overflow.push(widest)
    placed = placed.filter((c) => c !== widest)
  }

  const pitch = (itemRows?.rowHeight || 0) * PT_PER_INCH * fit.scale
  const neighbours = [...placed, ...long]
  for (const c of long) {
    const laidOut = layoutLongCell(c, neighbours, pitch)
    if (laidOut) placed.push(...laidOut)
    else overflow.push({ ...c, text: `รายการ ${itemNumber(c, itemRows)}: ${c.text}` })
  }

  const bottom = placed.reduce((max, c) => Math.max(max, c.baseline + c.ink.bottom * c.fitted), 0)

  return {
    pageCount: pages.length,
    scale: fit.scale,
    boost,
    itemPt,
    cells: placed,
    overflow,
    bottom: bottom || fit.bottom
  }
}
