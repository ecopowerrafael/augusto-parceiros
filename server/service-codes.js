export const ENGINE_SERVICE_CODES = Object.freeze(['ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE', 'MOTOR_V1'])

export const REGULARIZATION_SERVICE_CODES = Object.freeze([
  ...ENGINE_SERVICE_CODES,
  'LOWERED_SUSPENSION',
  'OTHER_MODIFICATIONS',
  'SUSPENSION_V1',
  'MODIFICATIONS_V1',
  'VEHICLE_TRANSFER',
])

export function normalizeServiceCode(value) {
  return String(value || '').trim().toUpperCase()
}

export function isEngineServiceCode(value) {
  return ENGINE_SERVICE_CODES.includes(normalizeServiceCode(value))
}

export function isNoInvoiceServiceCode(value) {
  return normalizeServiceCode(value) === 'ENGINE_NO_INVOICE'
}

export function isRegularizationServiceCode(value) {
  return REGULARIZATION_SERVICE_CODES.includes(normalizeServiceCode(value))
}
