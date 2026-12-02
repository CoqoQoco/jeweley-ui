const CARD_DPI = 300
const PDF_POINTS_PER_INCH = 72

// ใช้ legacy build (polyfill Promise.withResolvers ฯลฯ สำหรับเบราว์เซอร์เก่าที่ร้าน) — pdfjs-dist ใหญ่ — โหลดเฉพาะตอนพิมพ์บัตรเท่านั้น (dynamic import) ไม่เข้า bundle หลัก
async function loadPdfjs() {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    const worker = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  }
  return pdfjs
}

// แปลง PDF (Blob) → PNG base64 (ไม่มี data: prefix) หน้าละ 1 ภาพ ที่ 300 dpi
export async function renderPdfBlobToPngs(blob, dpi = CARD_DPI) {
  const pdfjs = await loadPdfjs()
  const data = new Uint8Array(await blob.arrayBuffer())
  const doc = await pdfjs.getDocument({ data }).promise
  const scale = dpi / PDF_POINTS_PER_INCH
  const images = []

  try {
    for (let pageNo = 1; pageNo <= doc.numPages; pageNo++) {
      const page = await doc.getPage(pageNo)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, canvas, viewport }).promise
      images.push(canvas.toDataURL('image/png').replace(/^data:image\/png;base64,/, ''))
      page.cleanup()
    }
  } finally {
    await doc.destroy()
  }

  return images
}
