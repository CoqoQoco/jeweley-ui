const THUMB_MAX_WIDTH = 400
const THUMB_QUALITY = 0.7

export function resizeImage(dataUrl, maxWidth = THUMB_MAX_WIDTH, quality = THUMB_QUALITY) {
  return new Promise((resolve) => {
    if (!dataUrl) {
      resolve(null)
      return
    }
    const img = new Image()
    img.onload = () => {
      try {
        const ratio = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1
        const w = Math.min(maxWidth, img.naturalWidth || maxWidth)
        const h = Math.max(1, Math.round(w / (ratio || 1)))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = dataUrl
  })
}
