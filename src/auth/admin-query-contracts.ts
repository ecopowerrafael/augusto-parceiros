export type AdminBudgetQuery = {
  page: number
  pageSize: number
  search?: string
  status?: string
  serviceCode?: string
  financialStatus?: string
}

export type AdminOrderQuery = {
  page: number
  pageSize: number
  search?: string
  financialStatus?: string
  operationalStatus?: string
  contractingMode?: string
  pendingDocuments?: string
  sort?: string
}

function appendIfPresent(params: URLSearchParams, key: string, value?: string) {
  if (value?.trim()) params.set(key, value.trim())
}

export function buildPremiumAdminBudgetsUrl(query: AdminBudgetQuery) {
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) })
  appendIfPresent(params, 'q', query.search)
  appendIfPresent(params, 'status', query.status)
  appendIfPresent(params, 'serviceCode', query.serviceCode)
  appendIfPresent(params, 'financialStatus', query.financialStatus)
  return `/api/budgets?${params.toString()}`
}

export function buildPremiumAdminOrdersUrl(query: AdminOrderQuery) {
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) })
  appendIfPresent(params, 'q', query.search)
  appendIfPresent(params, 'financialStatus', query.financialStatus)
  appendIfPresent(params, 'operationalStatus', query.operationalStatus)
  appendIfPresent(params, 'contractingMode', query.contractingMode)
  appendIfPresent(params, 'pendingDocuments', query.pendingDocuments)
  appendIfPresent(params, 'sort', query.sort)
  return `/api/orders/admin/list?${params.toString()}`
}
