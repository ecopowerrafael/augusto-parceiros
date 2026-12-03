/* @vitest-environment jsdom */

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PasswordRecoveryPage } from './AuthPages'

const { apiMock } = vi.hoisted(() => ({ apiMock: vi.fn() }))

vi.mock('./api', () => ({
  api: (...args: unknown[]) => apiMock(...args),
  csrfKey: 'doc_motor_csrf',
  saveCsrf: vi.fn(),
}))
vi.mock('../components/BrandLogo', () => ({ BrandLogo: () => <span>Doc Motor</span> }))
vi.mock('../simulator/conditions', () => ({ evaluateDeclarativeCondition: vi.fn() }))
vi.mock('../simulator/ServiceFieldRenderer', () => ({ ServiceFieldRenderer: () => null, shouldRenderServiceField: vi.fn() }))
vi.mock('../simulator/validation', () => ({ normalizeValidationIssues: vi.fn(), ValidationIssue: {} }))
vi.mock('../simulator/ServiceResultView', () => ({ ServiceResultView: () => null }))
vi.mock('./ModificationCatalogAdminPage', () => ({ ModificationCatalogAdminPage: () => null }))
vi.mock('./CommercialServicesPage', () => ({ CommercialServicesPage: () => null }))
vi.mock('./DeclarativeSimulationPage', () => ({ DeclarativeSimulationPage: () => null }))
vi.mock('../motor/MotorForm', () => ({ MotorForm: () => null }))
vi.mock('../suspension/SuspensionForm', () => ({ SuspensionForm: () => null }))
vi.mock('../modifications/ModificationsForm', () => ({ ModificationsForm: () => null }))
vi.mock('./SmtpPanel', () => ({ SmtpPanel: () => null }))
vi.mock('./PrivateStoragePanel', () => ({ PrivateStoragePanel: () => null }))
vi.mock('./PartnerReferralAdminPanel', () => ({ PartnerReferralAdminPanel: () => null }))

describe('recuperação de senha', () => {
  beforeEach(() => {
    apiMock.mockReset()
    apiMock.mockResolvedValue({ whatsapp: '' })
  })

  it('renderiza um único identificador e envia o contrato novo sem duplicar cliques', async () => {
    render(<PasswordRecoveryPage />)
    const input = screen.getByLabelText('E-mail, CPF ou CNPJ')
    expect(input.getAttribute('placeholder')).toBe('Digite seu e-mail, CPF ou CNPJ')
    fireEvent.change(input, { target: { value: '529.982.247-25' } })
    apiMock.mockResolvedValueOnce({ status: 'ok' })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar instruções' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviando instruções…' }))
    await waitFor(() => expect(apiMock).toHaveBeenCalledWith('/api/auth/forgot-password', expect.objectContaining({ body: JSON.stringify({ identifier: '529.982.247-25' }) })))
    expect(apiMock.mock.calls.filter(([path]) => path === '/api/auth/forgot-password')).toHaveLength(1)
  })
})
