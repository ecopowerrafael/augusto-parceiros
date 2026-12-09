import { prepareWithOpenCv } from './opencv-document-processing'

export type DocumentImageQuality = { width: number; height: number; brightness: number; contrast: number; sharpness: number; orientation: 'browser-decoded' | 'unavailable'; engine?: 'OPENCV' | 'CANVAS' }
export type PreparedDocumentImage = { blob: Blob; quality: DocumentImageQuality; transformed: boolean; strategy: string }

const clamp = (value: number) => Math.max(0, Math.min(255, value))

/**
 * Local, conservative preparation for camera/gallery images. The original file
 * is never replaced: the returned image is only an OCR working copy. OpenCV is
 * intentionally optional; browsers without a local OpenCV runtime use this
 * deterministic Canvas fallback instead of blocking a valid upload.
 */
export async function prepareDocumentImage(source: Blob): Promise<PreparedDocumentImage> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return { blob: source, quality: { width: 0, height: 0, brightness: 0, contrast: 0, sharpness: 0, orientation: 'unavailable' }, transformed: false, strategy: 'original (Canvas indisponível)' }
  const opencv = await prepareWithOpenCv(source)
  if (opencv.analysis.opencv) return { blob: opencv.blob, quality: { width: opencv.analysis.width, height: opencv.analysis.height, brightness: 0, contrast: 0, sharpness: opencv.analysis.sharpness || 0, orientation: 'browser-decoded', engine: 'OPENCV' }, transformed: opencv.transformed, strategy: opencv.analysis.strategy }
  const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' })
  const maxWidth = 2400
  const scale = Math.min(1, maxWidth / bitmap.width)
  const width = Math.max(1, Math.round(bitmap.width * scale)); const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true }); if (!context) { bitmap.close(); return { blob: source, quality: { width, height, brightness: 0, contrast: 0, sharpness: 0, orientation: 'browser-decoded' }, transformed: false, strategy: 'original (Canvas indisponível)' } }
  context.drawImage(bitmap, 0, 0, width, height); bitmap.close()
  const image = context.getImageData(0, 0, width, height); let sum = 0; let sumSquared = 0; let edges = 0; let samples = 0
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) { const index = (y * width + x) * 4; const gray = image.data[index] * 0.299 + image.data[index + 1] * 0.587 + image.data[index + 2] * 0.114; const previous = x ? (y * width + x - 1) * 4 : index; const left = image.data[previous] * 0.299 + image.data[previous + 1] * 0.587 + image.data[previous + 2] * 0.114; sum += gray; sumSquared += gray * gray; edges += Math.abs(gray - left); samples += 1 }
  const brightness = samples ? sum / samples : 0; const contrast = samples ? Math.sqrt(Math.max(0, sumSquared / samples - brightness * brightness)) : 0; const sharpness = samples ? edges / samples : 0
  // Keep color and document geometry. A mild grayscale/contrast pass helps
  // scanned camera frames but does not invent thresholded text or crop content.
  const adjustment = contrast < 32 ? 1.18 : 1
  if (adjustment !== 1) for (let index = 0; index < image.data.length; index += 4) { const gray = image.data[index] * 0.299 + image.data[index + 1] * 0.587 + image.data[index + 2] * 0.114; const value = clamp((gray - 128) * adjustment + 128); image.data[index] = value; image.data[index + 1] = value; image.data[index + 2] = value }
  if (adjustment !== 1) context.putImageData(image, 0, 0)
  const output = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Não foi possível preparar a imagem local.')), 'image/png'))
  return { blob: output, quality: { width, height, brightness, contrast, sharpness, orientation: 'browser-decoded' }, transformed: true, strategy: adjustment === 1 ? 'redimensionamento conservador' : 'redimensionamento + escala de cinza e contraste suave' }
}
