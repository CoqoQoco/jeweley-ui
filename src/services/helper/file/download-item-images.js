import { Zip, ZipPassThrough } from 'fflate'

import { stockImageNameVariants } from '@/services/helper/pdf/shared/pdf-images.js'

const INVALID_FILE_CHARS = /[/\\:*?"<>|]/g

export function sanitizeFileName(name) {
  return String(name ?? '')
    .replace(INVALID_FILE_CHARS, '-')
    .trim()
}

export function resolveItemCode(item) {
  return item?.stockNumberOrigin || item?.stockNumber || item?.mold || item?.productNumber || ''
}

export function buildUniqueNames(codes) {
  const used = new Map()
  return codes.map((code) => {
    const base = sanitizeFileName(code) || 'image'
    const count = (used.get(base) || 0) + 1
    used.set(base, count)
    return count === 1 ? base : `${base}-${count}`
  })
}

export function buildSeqNames(items, { seqFromItemNo = false } = {}) {
  const seqs = (items || []).map((item, index) => String(seqFromItemNo ? (item?.itemNo ?? index + 1) : index + 1))
  const width = Math.max(1, ...seqs.map((s) => s.length))
  return seqs.map((s) => s.padStart(width, '0'))
}

export function buildZipFileName(docNo, now = new Date()) {
  const doc = sanitizeFileName(docNo)
  if (doc) return `${doc}-รูป.zip`
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  return `รูปสินค้า-${dd}-${mm}-${now.getFullYear()}.zip`
}

export function decodeBase64Image(base64) {
  const raw = String(base64 || '').replace(/^data:[^;,]*;base64,/, '')
  const binary = atob(raw)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function detectImageExtension(bytes) {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  )
    return 'png'
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  )
    return 'gif'
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
    return 'webp'
  return 'jpg'
}

async function fetchItemImageBase64(item, getAzureBlobAsBase64) {
  if (item.imageBase64) return item.imageBase64

  const blobPath = item.imageBlobPath || item.imagePath
  if (!blobPath) return ''

  for (const variant of stockImageNameVariants(blobPath)) {
    const base64 = await getAzureBlobAsBase64(variant, 'stock')
    if (base64 && base64.length > 0) return base64
  }
  return ''
}

export function summarizeFailedCodes(failedCodes, limit = 10) {
  const list = Array.isArray(failedCodes) ? failedCodes : []
  return { text: list.slice(0, limit).join(', '), rest: Math.max(0, list.length - limit) }
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export async function downloadItemImagesZip({ docNo = '', items = [], nameBy = 'code', seqFromItemNo = false, onProgress } = {}) {
  const { getAzureBlobAsBase64 } = await import('@/config/azure-storage-config.js')

  const list = Array.isArray(items) ? items : []
  const bySeq = nameBy === 'seq'
  const seqNames = bySeq ? buildSeqNames(list, { seqFromItemNo }) : []
  const names = buildUniqueNames(bySeq ? seqNames : list.map(resolveItemCode))
  const fileName = buildZipFileName(docNo)

  const chunks = []
  let zipError = null
  const zip = new Zip((err, chunk) => {
    if (err) zipError = err
    else chunks.push(chunk)
  })

  let ok = 0
  let done = 0
  const failedIndexes = []

  await Promise.all(
    list.map(async (item, index) => {
      let bytes = null
      try {
        const base64 = await fetchItemImageBase64(item, getAzureBlobAsBase64)
        if (base64) bytes = decodeBase64Image(base64)
      } catch {
        bytes = null
      }

      if (bytes && bytes.length > 0) {
        const entry = new ZipPassThrough(`${names[index]}.${detectImageExtension(bytes)}`)
        zip.add(entry)
        entry.push(bytes, true)
        ok++
      } else {
        failedIndexes.push(index)
      }

      done++
      if (onProgress) onProgress(done, list.length)
    })
  )

  zip.end()
  if (zipError) throw zipError

  failedIndexes.sort((a, b) => a - b)
  const failedCodes = failedIndexes.map((i) => {
    if (!bySeq) return names[i]
    const code = resolveItemCode(list[i])
    return code ? `${seqNames[i]} (${code})` : seqNames[i]
  })
  const failed = failedCodes.length
  if (ok > 0) {
    triggerDownload(new Blob(chunks, { type: 'application/zip' }), fileName)
  }

  return { ok, failed, failedCodes, fileName }
}
