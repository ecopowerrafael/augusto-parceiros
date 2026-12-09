import { describe, expect, it } from 'vitest'
import { prepareDocumentImage } from './document-image-processing'

describe('document-image-processing', () => {
  it('preserva o arquivo quando o Canvas não está disponível', async () => {
    const source = new Blob(['imagem'], { type: 'image/webp' })
    const result = await prepareDocumentImage(source)
    expect(result.blob).toBe(source)
    expect(result.transformed).toBe(false)
  })
})
