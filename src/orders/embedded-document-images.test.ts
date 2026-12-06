import { describe, expect, it } from 'vitest'
import { classifyEmbeddedImageShape } from './embedded-document-images'

describe('imagens incorporadas em documentos', () => {
  it('separa QR Code, elemento institucional e candidato de imagem documental por estrutura', () => {
    expect(classifyEmbeddedImageShape(591, 591, 963 * 680)).toBe('QR_CODE')
    expect(classifyEmbeddedImageShape(113, 120, 963 * 680)).toBe('INSTITUTIONAL')
    expect(classifyEmbeddedImageShape(963, 680, 963 * 680)).toBe('DOCUMENT_IMAGE_CANDIDATE')
  })

  it('não trata dimensões semelhantes como identificação certa do componente', () => {
    expect(classifyEmbeddedImageShape(960, 680, 963 * 680)).toBe('DOCUMENT_IMAGE_CANDIDATE')
    expect(classifyEmbeddedImageShape(900, 900, 963 * 680)).toBe('UNKNOWN')
  })
})
