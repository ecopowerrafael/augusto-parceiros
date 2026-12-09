import { describe, expect, it, vi } from 'vitest'
import { listWithdrawalHistory } from './withdrawal-history.js'

describe('histórico paginado de saques', () => {
  it('consulta somente o beneficiário e separa saques ativos', async () => {
    const connection = { execute: vi.fn()
      .mockResolvedValueOnce([[{ total: 1 }]])
      .mockResolvedValueOnce([[{ id: 'w-1', status: 'APPROVED' }]]) }
    const result = await listWithdrawalHistory(connection, { ownerColumn: 'partner_company_id', ownerId: 'company-1', environment: 'TEST', query: { status: 'ACTIVE', page: '1', pageSize: '10' } })
    expect(result).toMatchObject({ total: 1, totalPages: 1, hasActive: true })
    expect(connection.execute.mock.calls[0][0]).toContain("w.status IN ('REQUESTED', 'APPROVED')")
    expect(connection.execute.mock.calls[0][1]).toEqual(['company-1', 'TEST'])
  })

  it('não permite coluna de proprietário fora da lista segura', async () => {
    await expect(listWithdrawalHistory({ execute: vi.fn() }, { ownerColumn: 'id; DROP TABLE withdrawal_requests', ownerId: 'x', environment: 'TEST', query: {} })).rejects.toThrow('WITHDRAWAL_OWNER_COLUMN_INVALID')
  })
})
