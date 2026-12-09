// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

describe('cliente HTTP autenticado', () => {
  it('renova o CSRF antes de repetir uma mutação rejeitada pelo middleware', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'CSRF_INVALID' }), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ csrfToken: 'fresh-token' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'APPROVED' }), { status: 200 }))

    await expect(api<{ status: string }>('/api/wallet/admin/withdrawals/withdrawal-1', { method: 'PATCH', body: '{}' })).resolves.toEqual({ status: 'APPROVED' })
    expect(sessionStorage.getItem('doc_motor_csrf')).toBe('fresh-token')
    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(Object.fromEntries(new Headers(fetcher.mock.calls[2][1]?.headers).entries())).toEqual({ 'content-type': 'application/json', 'x-csrf-token': 'fresh-token' })
  })

  it('não tenta repetir requisições de leitura após CSRF inválido', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ error: 'CSRF_INVALID' }), { status: 403 }))
    await expect(api('/api/wallet/admin/withdrawals')).rejects.toMatchObject({ code: 'CSRF_INVALID' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('propaga sessão expirada quando o token não pode ser renovado', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'CSRF_INVALID' }), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'AUTHENTICATION_REQUIRED' }), { status: 401 }))
    await expect(api('/api/wallet/admin/withdrawals/withdrawal-1', { method: 'PATCH', body: '{}' })).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
  })
})
