import { friendlyApiDetails, friendlyApiMessage, friendlyValidationMessages } from '../error-messages'

export type ApiResult = { user?: { id: string; role: string; status: string; name: string; email: string }; csrfToken?: string; status?: string; error?: string; fields?: Array<{ field: string; message: string }>; [key: string]: unknown }
export const csrfKey = 'doc_motor_csrf'
export const saveCsrf = (value?: string) => { if (value) sessionStorage.setItem(csrfKey, value) }
const csrf = () => sessionStorage.getItem(csrfKey) || ''

async function refreshSessionCsrf() {
  const response = await fetch('/api/auth/csrf', { credentials: 'include' })
  const body = response.status === 204 ? {} : await response.json().catch(() => ({})) as ApiResult
  if (!response.ok) {
    const error = new Error(response.status === 401 ? 'Sua sessão expirou. Entre novamente para continuar com segurança.' : 'A proteção da sessão expirou. Atualize a página e tente novamente.') as Error & { code?: string }
    error.code = response.status === 401 ? 'SESSION_EXPIRED' : String(body.error || 'CSRF_INVALID')
    throw error
  }
  saveCsrf(typeof body.csrfToken === 'string' ? body.csrfToken : undefined)
}

export async function api<T extends ApiResult = ApiResult>(path: string, options: RequestInit = {}): Promise<T> {
  const method = String(options.method || 'GET').toUpperCase()
  const mutation = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  const send = () => {
    const headers = new Headers(options.headers); headers.set('Content-Type', 'application/json')
    const token = csrf(); if (token) headers.set('X-CSRF-Token', token)
    return fetch(path, { ...options, headers, credentials: 'include' })
  }
  let response = await send()
  let body = response.status === 204 ? {} : await response.json().catch(() => ({})) as ApiResult
  if (!response.ok && mutation && body.error === 'CSRF_INVALID') {
    await refreshSessionCsrf()
    response = await send()
    body = response.status === 204 ? {} : await response.json().catch(() => ({})) as ApiResult
  }
  if (!response.ok) { const message = friendlyApiDetails(body.error, body.details) || friendlyValidationMessages(body.fields) || friendlyApiMessage(body.error, response.status); const error = new Error(message) as Error & { code?: string; details?: unknown }; error.code = String(body.error || ''); error.details = body.details || body.fields; throw error }
  saveCsrf(body.csrfToken)
  return body as T
}

export async function upload<T extends ApiResult = ApiResult>(path: string, file: Blob): Promise<T> {
  const send = () => { const headers = new Headers({ 'Content-Type': file.type }); const token = csrf(); if (token) headers.set('X-CSRF-Token', token); return fetch(path, { method: 'POST', body: file, headers, credentials: 'include' }) }
  let response = await send(); let body = response.status === 204 ? {} : await response.json().catch(() => ({})) as ApiResult
  if (!response.ok && body.error === 'CSRF_INVALID') { await refreshSessionCsrf(); response = await send(); body = response.status === 204 ? {} : await response.json().catch(() => ({})) as ApiResult }
  if (!response.ok) { const error = new Error(friendlyApiMessage(body.error, response.status)) as Error & { code?: string }; error.code = String(body.error || ''); throw error }
  saveCsrf(body.csrfToken); return body as T
}
