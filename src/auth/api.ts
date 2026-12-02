import { friendlyApiDetails, friendlyApiMessage, friendlyValidationMessages } from '../error-messages'

export type ApiResult = { user?: { id: string; role: string; status: string; name: string; email: string }; csrfToken?: string; status?: string; error?: string; fields?: Array<{ field: string; message: string }>; [key: string]: unknown }
export const csrfKey = 'doc_motor_csrf'
export const saveCsrf = (value?: string) => { if (value) sessionStorage.setItem(csrfKey, value) }
const csrf = () => sessionStorage.getItem(csrfKey) || ''

export async function api<T extends ApiResult = ApiResult>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers); headers.set('Content-Type', 'application/json')
  const token = csrf(); if (token) headers.set('X-CSRF-Token', token)
  const response = await fetch(path, { ...options, headers, credentials: 'include' })
  const body = response.status === 204 ? {} : await response.json().catch(() => ({}))
  if (!response.ok) { const message = friendlyApiDetails(body.error, body.details) || friendlyValidationMessages(body.fields) || friendlyApiMessage(body.error, response.status); const error = new Error(message) as Error & { code?: string; details?: unknown }; error.code = String(body.error || ''); error.details = body.details || body.fields; throw error }
  saveCsrf(body.csrfToken)
  return body as T
}
