export type CompletionRequirement = { code: string; label: string; satisfied: boolean; section: 'documents' | 'financial' | 'tasks' }
export type OrderRow = Record<string, unknown>
export type AdminOrderDetail = { order: OrderRow; events: OrderRow[]; payments: OrderRow[]; requests: OrderRow[]; documents: OrderRow[]; tasks: OrderRow[]; ledger: OrderRow[]; transitions: string[]; completion?: { ready: boolean; requirements: CompletionRequirement[] }; checklist: Record<string, number>; journey: { blockedRequestCodes?: string[] }; nextAction: { label: string; detail: string }; operationalData: { data: Record<string, OrderRow>; sourceMetadata: OrderRow; humanReviewStatus: string; updatedAt?: string | null } }
export const orderRecord = (value: unknown): OrderRow => value && typeof value === 'object' && !Array.isArray(value) ? value as OrderRow : {}
export const parseOrderRecord = (value: unknown) => { if (typeof value !== 'string') return orderRecord(value); try { return orderRecord(JSON.parse(value)) } catch { return {} } }
export const adminOrderDate = (value: unknown) => value ? new Date(`${String(value).replace(' ', 'T')}${/Z$|[+-]\d\d:\d\d$/.test(String(value)) ? '' : 'Z'}`).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : 'Não informada'
export const contractingModeLabels: Record<string, string> = { CLIENT_CHECKOUT: 'Contratação direta pelo cliente', PARTNER_CUSTOMER_PAYMENT_LINK: 'Cliente pagando pelo link do parceiro', PARTNER_NET_PAYMENT: 'Parceiro pagando o valor líquido' }
export { api as adminOrderApi } from '../auth/api'
