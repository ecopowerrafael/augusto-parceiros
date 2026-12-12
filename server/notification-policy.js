/* global URL */
import { createHash, ECDH } from 'node:crypto'
import { Buffer } from 'node:buffer'

export const categories = {
  ACCOUNT: 'Conta e cadastro', ORDERS: 'Orçamentos e pedidos', DOCUMENTS: 'Documentos e prazos',
  FINANCE: 'Pagamentos e carteira', REFERRALS: 'Indicações e parcerias', PROMOTIONS: 'Novidades e ofertas',
}
export const channels = ['INTERNAL', 'EMAIL', 'PUSH']
export const roles = ['CLIENT', 'PARTNER', 'REPRESENTATIVE', 'ADMINISTRATOR']
export const accountPaths = { CLIENT: '/cliente/minha-conta', PARTNER: '/parceiro/minha-conta', REPRESENTATIVE: '/representante/minha-conta', ADMINISTRATOR: '/admin/minha-conta' }
export const manualPaths = ['/', '/servicos', '/parceiros', '/consultas', ...Object.values(accountPaths)]
export const walletPaths = { PARTNER: '/parceiro/carteira', REPRESENTATIVE: '/representante/carteira', ADMINISTRATOR: '/admin/saques' }
export const eventTypes = {
  WELCOME: ['ACCOUNT', 'Bem-vindo!', 'Seu cadastro foi criado. Acesse sua conta para começar.'],
  REGISTRATION_REQUESTED: ['ACCOUNT', 'Cadastro recebido', 'Uma solicitação de cadastro foi registrada. Confira o andamento no painel.'],
  REGISTRATION_APPROVED: ['ACCOUNT', 'Cadastro aprovado', 'Seu cadastro foi aprovado. Acesse a plataforma para começar.'],
  REGISTRATION_REJECTED: ['ACCOUNT', 'Cadastro analisado', 'Sua solicitação não foi aprovada. Consulte a plataforma para mais informações.'],
  BUDGET_READY: ['ORDERS', 'Orçamento disponível', 'Seu orçamento está pronto para consulta.'],
  PAYMENT_CONFIRMED: ['FINANCE', 'Pagamento confirmado', 'O pagamento foi confirmado. Confira os próximos passos do serviço.'],
  DOCUMENT_REQUESTED: ['DOCUMENTS', 'Documento solicitado', 'A equipe solicitou um documento. Confira as orientações no pedido.'],
  DOCUMENT_SENT: ['DOCUMENTS', 'Documento recebido', 'Há um novo documento no pedido.'],
  DOCUMENT_APPROVED: ['DOCUMENTS', 'Documento aprovado', 'A equipe aprovou um documento do pedido.'],
  DOCUMENT_PENDING: ['DOCUMENTS', 'Documento com pendência', 'Confira a orientação da equipe para regularizar o documento pendente.'],
  DOCUMENT_REMINDER: ['DOCUMENTS', 'Lembrete de documento', 'Há um prazo documental próximo. Veja os detalhes no pedido.'],
  ORDER_UPDATED: ['ORDERS', 'Pedido atualizado', 'Uma etapa do seu serviço foi atualizada.'],
  ORDER_AUTHORIZATION: ['ORDERS', 'Autorização ou CSV', 'Confira as orientações sobre autorização ou CSV no pedido.'],
  ORDER_INSPECTION: ['ORDERS', 'Etapa de vistoria', 'Confira a etapa de vistoria e os próximos passos do pedido.'],
  ORDER_COMPLETED: ['ORDERS', 'Processo concluído', 'A equipe concluiu o serviço. Confira o resultado pelo painel.'],
  COMMISSION_RELEASED: ['FINANCE', 'Crédito na carteira', 'Um crédito de comissão ou honorários foi registrado. Consulte o extrato.'],
  EXTERNAL_HONORARIA: ['FINANCE', 'Honorários externos registrados', 'Consulte os honorários externos no painel financeiro.'],
  CLIENT_REFERRED: ['REFERRALS', 'Cliente indicado', 'Um cliente foi vinculado à sua indicação. Confira no painel.'],
  PARTNER_LINKED: ['REFERRALS', 'Parceiro vinculado', 'Uma parceria foi vinculada ao seu cadastro.'],
  WITHDRAWAL_REQUESTED: ['FINANCE', 'Saque solicitado', 'Uma solicitação de saque foi registrada. Consulte o andamento pelo painel.'],
  WITHDRAWAL_UPDATED: ['FINANCE', 'Saque atualizado', 'O status de uma solicitação de saque foi atualizado.'],
  MANUAL: ['ACCOUNT', 'Comunicado', 'Você recebeu um comunicado da equipe.'],
  PASSWORD_RESET: ['ACCOUNT', 'Redefinição de senha', 'Recebemos uma solicitação para redefinir a senha da sua conta. Use o botão abaixo para criar uma nova senha.'],
}
export const automaticEvents = Object.keys(eventTypes).filter((type) => !['PASSWORD_RESET', 'MANUAL'].includes(type))
export const emailVariables = ['nome', 'marca', 'titulo', 'mensagem', 'servico', 'status']
export const digest = (value) => createHash('sha256').update(value).digest('hex')

export function parseJson(value, fallback = {}) {
  if (value && typeof value === 'object') return value
  try { return JSON.parse(value) ?? fallback } catch { return fallback }
}

export function channelAllowed(category, channel, preference = {}) {
  const column = { INTERNAL: 'internal_enabled', EMAIL: 'email_enabled', PUSH: 'push_enabled' }[channel]
  if (!column) return false
  if (category === 'PROMOTIONS') return Boolean(preference[column])
  return preference[column] === undefined ? channel !== 'PUSH' : Boolean(preference[column])
}

/* eslint-disable no-control-regex -- Reject URL control characters before and after decoding. */
export function internalDestination(value, base) {
  if (typeof value !== 'string' || value.length > 300 || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return null
  try {
    const decoded = decodeURIComponent(value)
    if (decoded.startsWith('//') || /[\\\u0000-\u001f]/.test(decoded)) return null
    const url = new URL(value, base)
    if (url.origin !== new URL(base).origin || /^\/(api|media)(\/|$)/i.test(url.pathname)) return null
    return url.pathname + url.search + url.hash
  } catch { return null }
}

export function validPushEndpoint(value) {
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || url.href !== value || url.pathname === '/') return false
    const host = url.hostname
    return host === 'fcm.googleapis.com' ||
      host === 'updates.push.services.mozilla.com' ||
      host === 'web.push.apple.com' ||
      /^[a-z0-9-]+\.push\.apple\.com$/.test(host) ||
      /^[a-z0-9-]+\.notify\.windows\.com$/.test(host)
  } catch { return false }
}

export function validPushKeys(keys) {
  if (!/^[A-Za-z0-9_-]{87}$/.test(keys?.p256dh || '') || !/^[A-Za-z0-9_-]{22}$/.test(keys?.auth || '')) return false
  try { return ECDH.convertKey(Buffer.from(keys.p256dh, 'base64url'), 'prime256v1').length === 65 } catch { return false }
}

export function validEmailTemplate(subject, message) {
  return !/[\r\n]/.test(subject) && [...(subject + message).matchAll(/\{\{([^{}]+)}}/g)].every((match) => emailVariables.includes(match[1].trim()))
}

export function applyEmailTemplate(text, variables) {
  return text.replace(/\{\{([^{}]+)}}/g, (_match, name) => String(variables[name.trim()] ?? ''))
}

export function simulatedTransport({ appEnv, enabled, environment, testOnly }) {
  return appEnv !== 'production' || !enabled || environment === 'TEST' || Boolean(testOnly)
}
