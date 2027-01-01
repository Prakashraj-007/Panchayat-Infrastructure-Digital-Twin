const MAX_BYTES = 1.5 * 1024 * 1024
const MAX_SIDE = 1920
const QUALITY = 0.82
/** What the server accepts. Other kinds are turned into JPEG. */
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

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

/**
 * Shrinks photos larger than 1.5 MB to JPEG (max 1920 px), preserving `lastModified` for photoForm().
 * A file that is not a readable photo is refused here, because the server would refuse it later.
 */
export async function compressPhoto(file: File): Promise<PreparedPhoto> {
  const image = await loadImage(file).catch(() => {
    throw new Error('This photo could not be opened. Take it again, or choose a JPEG, PNG or WebP photo.')
  })
  const asItIs = { file, originalBytes: file.size, compressed: false }
  const accepted = ACCEPTED.includes(file.type)
  if (accepted && file.size <= MAX_BYTES) return asItIs

  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
  const blob = await canvasToJpeg(canvas)
  if (accepted && (!blob || blob.size >= file.size)) return asItIs
  if (!blob) throw new Error('This kind of photo cannot be used. Choose a JPEG, PNG or WebP photo.')
  const name = `${file.name.replace(/\.[^.]+$/, '') || 'photo'}.jpg`
  return {
    file: new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified }),
    originalBytes: file.size, compressed: true,
  }
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
