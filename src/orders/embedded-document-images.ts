import type { PDFPageProxy } from 'pdfjs-dist/types/src/display/api'

export type EmbeddedImageClassification = 'QR_CODE' | 'INSTITUTIONAL' | 'DOCUMENT_IMAGE_CANDIDATE' | 'UNKNOWN'
export type EmbeddedImageMetadata = {
  id: string
  sourceId?: string
  page: number
  width: number
  height: number
  aspectRatio: number
  areaRatio: number
  transform: [number, number, number, number, number, number]
  classification: EmbeddedImageClassification
  confidence: 'structural' | 'uncertain'
}
export type EmbeddedImage = { metadata: EmbeddedImageMetadata; blob: Blob }

const IDENTITY: [number, number, number, number, number, number] = [1, 0, 0, 1, 0, 0]
const IMAGE_OPS = new Set([85, 86, 87, 88, 89, 90])

export function classifyEmbeddedImageShape(width: number, height: number, maxArea: number): EmbeddedImageClassification {
  const ratio = width / Math.max(height, 1)
  const areaRatio = (width * height) / Math.max(maxArea, 1)
  if (areaRatio < 0.05) return 'INSTITUTIONAL'
  if (ratio >= 0.85 && ratio <= 1.15 && areaRatio < 0.7) return 'QR_CODE'
  if (ratio >= 1.2 && ratio <= 1.7) return 'DOCUMENT_IMAGE_CANDIDATE'
  return 'UNKNOWN'
}

async function objectFor(page: PDFPageProxy, id: string): Promise<unknown> {
  if (page.objs.has(id)) return page.objs.get(id)
  return new Promise((resolve) => page.objs.get(id, resolve))
}

async function imageBlob(value: unknown): Promise<{ width: number; height: number; blob: Blob } | null> {
  if (!value || typeof value !== 'object') return null
  const image = value as { width?: number; height?: number; data?: Uint8ClampedArray; bitmap?: ImageBitmap; src?: string }
  const width = Number(image.width || image.bitmap?.width || 0)
  const height = Number(image.height || image.bitmap?.height || 0)
  if (!width || !height || (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined')) return null
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(width, height)
  canvas.width = width; canvas.height = height
  const context = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null
  if (!context) return null
  if (image.bitmap) context.drawImage(image.bitmap, 0, 0)
  else if (image.data && 'putImageData' in context) context.putImageData(new ImageData(new Uint8ClampedArray(image.data), width, height), 0, 0)
  else return null
  const blob = 'toBlob' in canvas ? await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png')) : await canvas.convertToBlob({ type: 'image/png' })
  return blob ? { width, height, blob } : null
}

export async function extractEmbeddedImages(page: PDFPageProxy, pageNumber: number): Promise<EmbeddedImage[]> {
  const operatorList = await page.getOperatorList()
  const items: Array<{ id: string; width: number; height: number; transform: [number, number, number, number, number, number]; blob: Blob }> = []
  let transform = IDENTITY
  for (let index = 0; index < operatorList.fnArray.length; index += 1) {
    const fn = Number(operatorList.fnArray[index])
    const args = operatorList.argsArray[index] as unknown[] | undefined
    if (fn === 12 && args?.length === 6) transform = args.map(Number) as [number, number, number, number, number, number]
    if (!IMAGE_OPS.has(fn) || !args?.length || typeof args[0] !== 'string') continue
    const rendered = await imageBlob(await objectFor(page, args[0]))
    if (rendered) items.push({ id: args[0], width: rendered.width, height: rendered.height, transform, blob: rendered.blob })
  }
  const maxArea = Math.max(...items.map((item) => item.width * item.height), 1)
  const classified = items.map((item) => ({ ...item, classification: classifyEmbeddedImageShape(item.width, item.height, maxArea) }))
  const occurrence = new Map<EmbeddedImageClassification, number>()
  return classified.map((item) => {
    const index = (occurrence.get(item.classification) || 0) + 1
    occurrence.set(item.classification, index)
    const metadata: EmbeddedImageMetadata = { id: `document-image-p${pageNumber}-${item.classification.toLowerCase()}-${index}`, sourceId: item.id, page: pageNumber, width: item.width, height: item.height, aspectRatio: item.width / item.height, areaRatio: (item.width * item.height) / maxArea, transform: item.transform, classification: item.classification, confidence: 'uncertain' }
    return { metadata, blob: item.blob }
  })
}
