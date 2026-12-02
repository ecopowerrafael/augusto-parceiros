import { describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ execute: vi.fn() }))

vi.mock('./database.js', () => ({ getDatabasePool: () => ({ execute: state.execute }) }))
vi.mock('./auth.js', () => ({
  requireCsrf: (_request, _response, next) => next(),
  requireRole: () => (_request, _response, next) => next(),
  writeAudit: vi.fn(),
}))

const { createConsultationRouter } = await import('./consultations.js')
const router = createConsultationRouter({ databaseRequired: (_request, _response, next) => next(), activeAccount: (_request, _response, next) => next() })

function invoke(user, url = '/api/consultations/catalog') {
  return new Promise((resolve, reject) => {
    const request = { method: 'GET', url, query: {}, ...(user ? { auth: { user } } : {}) }
    const response = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this },
      json(body) { resolve({ status: this.statusCode, body }); return this },
    }
    router.handle(request, response, (error) => error ? reject(error) : resolve({ status: response.statusCode }))
  })
}

const catalogRow = { code: 'ENGINE_REGISTRATION', title: 'Cadastro de motor', description: 'Atendimento', category: 'Veicular', input_types_json: '["MOTOR"]', required_inputs_json: '["MOTOR"]', client_price_cents: 7990, price_mode: 'FIXED', partner_discount_percent: 30, is_crlv: 0, highlighted: 0 }
const crlvRow = { code: 'CRLV_E', title: 'Emissão de CRLV-e', description: 'Documento', category: 'Documental', input_types_json: '["PLACA"]', required_inputs_json: '["PLACA"]', client_price_cents: null, price_mode: 'UF_TABLE', partner_discount_percent: 30, is_crlv: 1, highlighted: 0 }

describe('integração da central de consultas', () => {
  it('permite parceiro ativo vinculado a empresa ACTIVE e usa o desconto persistido', async () => {
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('SELECT pc.status')) return [[{ status: 'ACTIVE' }]]
      if (statement.includes('SELECT DISTINCT category')) return [[{ category: 'Veicular' }, { category: 'Documental' }]]
      if (statement.includes('FROM consultation_catalog')) return [[catalogRow]]
      if (statement.includes('COALESCE(NULLIF(trade_name')) return [[{ company_name: 'Oficina Teste' }]]
      return [[]]
    })
    const response = await invoke({ id: 'partner-1', role: 'PARTNER', status: 'ACTIVE' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ categories: ['Veicular', 'Documental'], partnerCompanyName: 'Oficina Teste' })
    expect(response.body.items[0]).toMatchObject({ partnerPriceCents: 5593, partnerMarginCents: 2397 })
  })

  it.each(['PENDING', 'SUSPENDED', 'REJECTED'])('recusa parceiro com empresa %s', async (companyStatus) => {
    state.execute.mockResolvedValue([[{ status: companyStatus }]])
    const response = await invoke({ id: 'partner-1', role: 'PARTNER', status: 'ACTIVE' })
    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'PARTNER_COMPANY_NOT_ACTIVE' })
  })

  it('carrega cliente ativo sem exigir vínculo de empresa', async () => {
    state.execute.mockImplementation(async (sql) => String(sql).includes('SELECT DISTINCT category') ? [[{ category: 'Veicular' }]] : [[catalogRow]])
    const response = await invoke({ id: 'client-1', role: 'CLIENT', status: 'ACTIVE' })
    expect(response.status).toBe(200)
    expect(response.body.items[0]).not.toHaveProperty('partnerPriceCents')
  })

  it('expõe catálogo público sem economia interna de parceiro e sem autenticação', async () => {
    state.execute.mockImplementation(async (sql) => String(sql).includes('SELECT DISTINCT category') ? [[{ category: 'Veicular' }]] : [[catalogRow]])
    const response = await invoke(undefined, '/api/consultations/public-catalog')
    expect(response.status).toBe(200)
    expect(response.body.items[0]).toMatchObject({ code: 'ENGINE_REGISTRATION', clientPriceCents: 7990 })
    expect(response.body.items[0]).not.toHaveProperty('partnerPriceCents')
    expect(response.body.items[0]).not.toHaveProperty('partnerDiscountPercent')
    expect(response.body.items[0]).not.toHaveProperty('partnerMarginCents')
    expect(response.body).not.toHaveProperty('partnerCompanyName')
  })

  it.each([undefined, { id: 'partner-1', role: 'PARTNER', status: 'ACTIVE' }])('não expõe desconto do parceiro no CRLV público para sessão %s', async (user) => {
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('SELECT DISTINCT category')) return [[{ category: 'Documental' }]]
      if (statement.includes('FROM consultation_uf_prices')) return [[{ service_code: 'CRLV_E', uf: 'SP', uf_name: 'São Paulo', client_price_cents: 12000, price_mode: 'FIXED', partner_discount_percent: 30 }]]
      return [[crlvRow]]
    })
    const response = await invoke(user, '/api/consultations/public-catalog')
    expect(response.status).toBe(200)
    expect(response.body.crlvUfPrices[0]).toMatchObject({ service_code: 'CRLV_E', uf: 'SP', clientPriceCents: 12000, priceMode: 'FIXED' })
    expect(response.body.crlvUfPrices[0]).not.toHaveProperty('partner_discount_percent')
    expect(response.body.crlvUfPrices[0]).not.toHaveProperty('partnerDiscountPercent')
    expect(response.body.crlvUfPrices[0]).not.toHaveProperty('partnerPriceCents')
  })
})
