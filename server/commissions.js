export const COMMISSION_MODELS = ['NONE', 'SERVICE_PERCENTAGE', 'HONORARIUM_PERCENTAGE', 'FULL_HONORARIUM', 'FIXED_AMOUNT']

export async function loadPartnerCommission(pool, companyId = null) {
  let defaultConfig = null
  try {
    const [[settings]] = await pool.execute('SELECT default_model AS model, default_percentage AS percentage, default_fixed_amount_cents AS fixedAmountCents, honorarium_only FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
    defaultConfig = settings || null
    if (companyId) {
      const [[override]] = await pool.execute('SELECT model, percentage, fixed_amount_cents AS fixedAmountCents, honorarium_only FROM partner_commission_overrides WHERE partner_company_id = ? LIMIT 1', [companyId])
      return resolveCommissionConfig(defaultConfig, override)
    }
  } catch (error) {
    if (!['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error.code)) throw error
  }
  return defaultConfig
}

export function validateCommissionConfig(config) {
  if (!COMMISSION_MODELS.includes(config.model)) throw new Error('INVALID_COMMISSION_MODEL')
  if (config.model.includes('PERCENTAGE') && (!Number.isFinite(Number(config.percentage)) || Number(config.percentage) < 0 || Number(config.percentage) > 100)) throw new Error('INVALID_COMMISSION_PERCENTAGE')
  if (config.model === 'FIXED_AMOUNT' && (!Number.isInteger(config.fixedAmountCents) || config.fixedAmountCents < 0)) throw new Error('INVALID_COMMISSION_AMOUNT')
  return config
}

export function resolveCommissionConfig(globalConfig, partnerOverride) {
  return partnerOverride && partnerOverride.model ? partnerOverride : globalConfig
}

export function evaluateCommission(config, charges) {
  validateCommissionConfig(config)
  const normalized = charges.map((charge) => {
    const amount = charge.amountCents ?? charge.total_cents ?? charge.amount_cents
    const publicFee = charge.isPublicFee === true || charge.isPublicFee === 1 || String(charge.isPublicFee).toLowerCase() === 'true' || String(charge.isPublicFee) === '1'
    const nature = String(charge.chargeNature ?? charge.charge_nature ?? '').toUpperCase()
    return { ...charge, amountCents: amount === null || amount === undefined ? NaN : Number(amount), isHonorarium: nature ? nature === 'HONORARY' : Boolean(charge.isHonorarium), isPublicFee: publicFee || nature === 'PUBLIC_FEE' }
  })
  if (normalized.some((charge) => !Number.isSafeInteger(charge.amountCents) || charge.amountCents < 0)) throw new Error('UNDEFINED_CHARGE_AMOUNT')
  const total = normalized.reduce((sum, charge) => sum + charge.amountCents, 0)
  const honorarium = normalized.filter((charge) => charge.isHonorarium && !charge.isPublicFee).reduce((sum, charge) => sum + charge.amountCents, 0)
  const serviceTotal = normalized.filter((charge) => !charge.isPublicFee).reduce((sum, charge) => sum + charge.amountCents, 0)
  let commissionCents = 0
  if (config.model === 'SERVICE_PERCENTAGE') commissionCents = Math.round(serviceTotal * Number(config.percentage) / 100)
  if (config.model === 'HONORARIUM_PERCENTAGE') commissionCents = Math.round(honorarium * Number(config.percentage) / 100)
  if (config.model === 'FULL_HONORARIUM') commissionCents = honorarium
  if (config.model === 'FIXED_AMOUNT') commissionCents = config.fixedAmountCents
  if (commissionCents > serviceTotal) throw new Error('COMMISSION_EXCEEDS_BALANCE')
  return { totalCents: total, eligibleServiceCents: serviceTotal, eligibleHonorariumCents: honorarium, commissionCents }
}

/**
 * Produces the immutable commercial snapshot stored with a budget.
 * The calculation deliberately receives the evaluated billing items, so fees
 * and technical results are not reconstructed later from mutable catalog data.
 */
export function buildCommissionSnapshot(config, charges, { beneficiaryCompanyId = null, origin = 'DIRECT' } = {}) {
  const safeConfig = config && config.model ? config : { model: 'NONE', percentage: null, fixedAmountCents: null, honorariumOnly: false }
  const result = evaluateCommission(safeConfig, charges)
  return {
    model: safeConfig.model,
    percentage: safeConfig.percentage ?? null,
    fixedAmountCents: safeConfig.fixedAmountCents ?? null,
    honorariumOnly: Boolean(safeConfig.honorariumOnly),
    beneficiaryCompanyId,
    origin,
    eligibleServiceCents: result.eligibleServiceCents,
    eligibleHonorariumCents: result.eligibleHonorariumCents,
    commissionCents: beneficiaryCompanyId && origin !== 'DIRECT' ? result.commissionCents : 0,
  }
}
