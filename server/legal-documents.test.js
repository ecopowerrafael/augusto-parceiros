import { describe, expect, it } from 'vitest'
import { LEGAL_DOCUMENTS, legalDocumentText } from './legal-documents.js'

describe('documentos legais', () => {
  it('mantém versões e conteúdo não vazio para os dois documentos públicos', () => {
    expect(LEGAL_DOCUMENTS.terms.version).toBe('2026-11-30')
    expect(LEGAL_DOCUMENTS.privacy.version).toBe('2026-11-30')
    expect(legalDocumentText(LEGAL_DOCUMENTS.terms)).toContain('não representa garantia de aprovação')
    expect(legalDocumentText(LEGAL_DOCUMENTS.privacy)).toContain('O Doc Motor não comercializa dados pessoais')
  })
})
