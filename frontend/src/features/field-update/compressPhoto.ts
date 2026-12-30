const MAX_BYTES = 1.5 * 1024 * 1024
const MAX_SIDE = 1920
const QUALITY = 0.82

export interface PreparedPhoto {
  file: File
  originalBytes: number
  compressed: boolean
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read this image.'))
    }
    image.src = url
  })
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
}

/** Shrinks photos larger than 1.5 MB to JPEG (max 1920 px), preserving `lastModified` for photoForm(). */
export async function compressPhoto(file: File): Promise<PreparedPhoto> {
  if (file.size <= MAX_BYTES) {
    return { file, originalBytes: file.size, compressed: false }
  }
  try {
    const image = await loadImage(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return { file, originalBytes: file.size, compressed: false }
    ctx.drawImage(image, 0, 0, width, height)
    const blob = await canvasToJpeg(canvas)
    if (!blob || blob.size >= file.size) {
      return { file, originalBytes: file.size, compressed: false }
    }
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo'
    const compressedFile = new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
      lastModified: file.lastModified,
    })
    return { file: compressedFile, originalBytes: file.size, compressed: true }
  } catch {
    return { file, originalBytes: file.size, compressed: false }
  }
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
