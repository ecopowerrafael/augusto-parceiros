const OWNER_COLUMNS = new Set(['partner_company_id', 'beneficiary_user_id'])
const STATUS_VALUES = new Set(['REQUESTED', 'APPROVED', 'PAID', 'REJECTED', 'CANCELLED'])

const numberParam = (value, fallback, max) => {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback
}

export function withdrawalHistoryParams(query = {}) {
  const requestedStatus = String(query.status || '').toUpperCase()
  return {
    status: requestedStatus === 'ACTIVE' || STATUS_VALUES.has(requestedStatus) ? requestedStatus : '',
    page: numberParam(query.page, 1, 100000),
    pageSize: numberParam(query.pageSize, 10, 50),
  }
}

export async function listWithdrawalHistory(connection, { ownerColumn, ownerId, environment, query }) {
  if (!OWNER_COLUMNS.has(ownerColumn)) throw new Error('WITHDRAWAL_OWNER_COLUMN_INVALID')
  const { status, page, pageSize } = withdrawalHistoryParams(query)
  const conditions = [`w.${ownerColumn} = ?`, 'w.financial_environment = ?']
  const params = [ownerId, environment]
  if (status === 'ACTIVE') conditions.push("w.status IN ('REQUESTED', 'APPROVED')")
  else if (STATUS_VALUES.has(status)) { conditions.push('w.status = ?'); params.push(status) }
  const where = conditions.join(' AND ')
  const [[count]] = await connection.execute(`SELECT COUNT(*) AS total FROM withdrawal_requests w WHERE ${where}`, params)
  const total = Number(count?.total || 0)
  const offset = (page - 1) * pageSize
  const [items] = await connection.execute(`SELECT w.id, w.amount_cents, w.status, w.financial_environment, w.pix_key, w.beneficiary_name, w.created_at, w.reviewed_at, w.paid_at, w.rejection_reason,
    (SELECT JSON_UNQUOTE(JSON_EXTRACT(al.metadata, '$.pixKeyType')) FROM audit_logs al
      WHERE al.entity_type = 'withdrawal_request' AND al.entity_id = w.id
        AND al.action IN ('WITHDRAWAL_REQUESTED', 'REPRESENTATIVE_WITHDRAWAL_REQUESTED')
      ORDER BY al.created_at ASC LIMIT 1) AS pix_key_type
    FROM withdrawal_requests w WHERE ${where} ORDER BY w.created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset])
  return { items, page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)), hasActive: status === 'ACTIVE' || items.some((item) => ['REQUESTED', 'APPROVED'].includes(item.status)) }
}
