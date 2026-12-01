import type { Img } from './types'

// Re-encode ke PNG/JPEG supaya docx selalu dapat tipe yang didukung, dan kecilkan ukuran.
export async function readImage(file: File, maxPx = 1400): Promise<Img> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, maxPx / bmp.width)
  const w = Math.round(bmp.width * k)
  const h = Math.round(bmp.height * k)
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  cv.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  const jpeg = file.type === 'image/jpeg'
  return { src: cv.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.88), w, h }
}
