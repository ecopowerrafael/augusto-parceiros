import { saveCsrf } from '../auth/api'

type BudgetResponse = Record<string, unknown>

type BudgetApiError = Error & { code?: string; details?: unknown }

async function readResponse(response: Response): Promise<BudgetResponse> {
  return await response.json().catch(() => ({})) as BudgetResponse
}

function toError(body: BudgetResponse, status: number): BudgetApiError {
  const error = new Error(String(body.error || 'Não foi possível gerar o orçamento.')) as BudgetApiError
  error.code = String(body.error || (status === 401 ? 'SESSION_EXPIRED' : ''))
  error.details = body.details
  return error
}

async function refreshSessionCsrf() {
  const response = await fetch('/api/auth/csrf', { credentials: 'include' })
  const body = await readResponse(response)
  if (!response.ok) throw toError({ ...body, error: response.status === 401 ? 'SESSION_EXPIRED' : body.error }, response.status)
  saveCsrf(typeof body.csrfToken === 'string' ? body.csrfToken : undefined)
}

export async function requestPublicBudget<T extends BudgetResponse>(payload: Record<string, unknown>): Promise<T> {
  let refreshed = false
  while (true) {
    const csrf = sessionStorage.getItem('doc_motor_csrf') || ''
    const response = await fetch('/api/budgets/public', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
      body: JSON.stringify(payload),
    })
    const body = await readResponse(response)
    if (response.ok) return body as T
    if (body.error === 'CSRF_INVALID' && !refreshed) {
      refreshed = true
      await refreshSessionCsrf()
      continue
    }
    throw toError(body, response.status)
  }
}
