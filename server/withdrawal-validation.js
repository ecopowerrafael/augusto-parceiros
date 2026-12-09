import { isCnpj, isCpf } from './auth.js'

export const PIX_KEY_TYPES = Object.freeze(['CPF', 'CNPJ', 'EMAIL', 'PHONE', 'RANDOM'])

const digits = (value) => String(value || '').replace(/\D/g, '')

export function normalizePixKeyType(value) {
  const type = String(value || '').trim().toUpperCase()
  return PIX_KEY_TYPES.includes(type) ? type : null
}

export function normalizePixKey(type, value) {
  const normalizedType = normalizePixKeyType(type)
  const raw = String(value || '').trim()
  if (!normalizedType || !raw) return null
  if (normalizedType === 'CPF') return digits(raw)
  if (normalizedType === 'CNPJ') return digits(raw)
  if (normalizedType === 'PHONE') return digits(raw)
  if (normalizedType === 'EMAIL') return raw.toLowerCase()
  return raw.replace(/\s/g, '')
}

export function validatePixKey(type, value) {
  const normalizedType = normalizePixKeyType(type)
  const normalized = normalizePixKey(normalizedType, value)
  if (!normalizedType || !normalized) return { valid: false, type: normalizedType, value: normalized, reason: 'Tipo e chave Pix são obrigatórios.' }
  if (normalizedType === 'CPF') return { valid: isCpf(normalized), type: normalizedType, value: normalized, reason: 'Informe um CPF válido.' }
  if (normalizedType === 'CNPJ') return { valid: isCnpj(normalized), type: normalizedType, value: normalized, reason: 'Informe um CNPJ válido.' }
  if (normalizedType === 'EMAIL') return { valid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized), type: normalizedType, value: normalized, reason: 'Informe um e-mail válido.' }
  if (normalizedType === 'PHONE') return { valid: /^(?:55)?[1-9][0-9]{10}$/.test(normalized), type: normalizedType, value: normalized, reason: 'Informe um telefone celular válido.' }
  return { valid: /^(?:[a-f0-9]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.test(normalized), type: normalizedType, value: normalized, reason: 'Informe uma chave aleatória válida.' }
}

export function validateWithdrawalRequest(request, response, next) {
  const result = validatePixKey(request.body?.pixKeyType, request.body?.pixKey)
  if (!result.valid) return response.status(400).json({ error: 'WITHDRAWAL_PIX_KEY_INVALID', message: result.reason })
  request.body = { ...request.body, pixKeyType: result.type, pixKey: result.value }
  return next()
}
