// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestPublicBudget } from './public-budget-api'

describe('requestPublicBudget', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  it('envia orçamento anônimo sem CSRF e preserva o payload', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ status: 'AVAILABLE' }), { status: 201 }))
    await requestPublicBudget({ serviceCode: 'OTHER_MODIFICATIONS', answers: { 'vehicle_target.state': 'SP' } })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [, options] = fetchMock.mock.calls[0]
    expect(options?.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(String(options?.body))).toEqual({ serviceCode: 'OTHER_MODIFICATIONS', answers: { 'vehicle_target.state': 'SP' } })
  })

  it('renova o CSRF uma única vez para sessão válida e repete a operação', async () => {
    sessionStorage.setItem('doc_motor_csrf', 'stale-token')
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'CSRF_INVALID' }), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ csrfToken: 'fresh-token' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'AVAILABLE' }), { status: 201 }))
    await requestPublicBudget({ serviceCode: 'ENGINE_REGISTRATION', answers: {} })
    expect(sessionStorage.getItem('doc_motor_csrf')).toBe('fresh-token')
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[2][1]?.headers).toEqual({ 'Content-Type': 'application/json', 'X-CSRF-Token': 'fresh-token' })
  })

  it('diferencia sessão expirada ao renovar o token', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'CSRF_INVALID' }), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'AUTHENTICATION_REQUIRED' }), { status: 401 }))
    await expect(requestPublicBudget({ serviceCode: 'LOWERED_SUSPENSION', answers: {} })).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
  })

  it('preserva códigos de origem e autorização sem tentar repetir', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ error: 'ORIGIN_NOT_ALLOWED' }), { status: 403 }))
    await expect(requestPublicBudget({ serviceCode: 'ENGINE_REGISTRATION', answers: {} })).rejects.toMatchObject({ code: 'ORIGIN_NOT_ALLOWED' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
