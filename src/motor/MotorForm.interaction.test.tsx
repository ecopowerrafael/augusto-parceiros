// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MotorForm } from './MotorForm'

const definition = {
  implementation: 'MOTOR_V1',
  service: { name: 'Cadastro de motor' },
  fields: [
    { field_key: 'vehicle_target.plate', label: 'Placa do veículo', field_type: 'VEHICLE_PLATE', is_required: true },
    { field_key: 'vehicle_target.category', label: 'Categoria veicular', field_type: 'SINGLE_SELECT', is_required: true },
    { field_key: 'vehicle_target.state', label: 'UF do veículo', field_type: 'SINGLE_SELECT', is_required: true },
    { field_key: 'engine.has_invoice', label: 'O motor possui nota fiscal?', field_type: 'YES_NO', is_required: true },
    { field_key: 'vehicle_target.power_cv', label: 'Potência original (CV)', field_type: 'DECIMAL', visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
    { field_key: 'vehicle_target.engine_cc', label: 'Cilindrada original (cm³)', field_type: 'INTEGER', visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
    { field_key: 'vehicle_target.fuel', label: 'Combustível original', field_type: 'SINGLE_SELECT', visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
    { field_key: 'engine.identification_mode', label: 'Como identificar o motor de origem?', field_type: 'SINGLE_SELECT', visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
    { field_key: 'vehicle_donor.plate', label: 'Placa do veículo de origem', field_type: 'VEHICLE_PLATE', visibility_condition: { all: [{ field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' }, { field: 'engine.identification_mode', operator: 'EQUALS', value: 'PLATE' }] } },
    { field_key: 'vehicle_donor.power_cv', label: 'Potência do motor (CV)', field_type: 'DECIMAL', visibility_condition: { all: [{ field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' }, { any: [{ field: 'engine.identification_mode', operator: 'EQUALS', value: 'PLATE' }, { field: 'engine.identification_mode', operator: 'EQUALS', value: 'MANUAL' }] }] } },
    { field_key: 'vehicle_donor.engine_cc', label: 'Cilindrada do motor (cm³)', field_type: 'INTEGER', visibility_condition: { all: [{ field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' }, { any: [{ field: 'engine.identification_mode', operator: 'EQUALS', value: 'PLATE' }, { field: 'engine.identification_mode', operator: 'EQUALS', value: 'MANUAL' }] }] } },
    { field_key: 'vehicle_donor.fuel', label: 'Combustível do motor', field_type: 'SINGLE_SELECT', visibility_condition: { all: [{ field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' }, { any: [{ field: 'engine.identification_mode', operator: 'EQUALS', value: 'PLATE' }, { field: 'engine.identification_mode', operator: 'EQUALS', value: 'MANUAL' }] }] } },
    { field_key: 'motorcycle.compatibility_declaration', label: 'Confirmo a mesma cilindrada', description: 'A declaração é orientativa.', field_type: 'CHECKBOX', visibility_condition: { field: 'vehicle_target.category', operator: 'EQUALS', value: 'MOTORCYCLE' } },
  ],
  options: {
    'vehicle_target.category': [{ value: 'MOTORCYCLE', label: 'Motocicleta' }, { value: 'AUTOMOBILE', label: 'Automóvel' }],
    'vehicle_target.state': [{ value: 'SP', label: 'São Paulo' }],
    'engine.has_invoice': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }],
    'vehicle_target.fuel': [{ value: 'FLEX', label: 'Flex' }],
    'engine.identification_mode': [{ value: 'PLATE', label: 'Consultar pela placa' }, { value: 'MANUAL', label: 'Informar dados manualmente' }, { value: 'UNKNOWN', label: 'Não sei informar' }],
    'vehicle_donor.fuel': [{ value: 'FLEX', label: 'Flex' }],
  },
}

describe('MotorForm — interação real do formulário', () => {
  afterEach(() => cleanup())
  beforeEach(() => {
    vi.restoreAllMocks()
    HTMLElement.prototype.scrollIntoView = vi.fn()
    vi.stubGlobal('fetch', vi.fn(async (path: string) => path.endsWith('/definition') ? { ok: true, json: async () => definition } : { ok: false, status: 422, json: async () => ({ error: 'INVALID_SIMULATION_INPUT', details: [{ field: 'vehicle_target.plate', message: 'Preencha este campo para continuar.' }] }) }))
  })

  it('organiza campos técnicos para placa/manual e oculta a placa no modo manual', async () => {
    render(<MotorForm apiBase="/api/admin/motor" />)
    await screen.findByText(/Identificação do veículo/)
    fireEvent.change(screen.getByLabelText(/Categoria veicular/), { target: { value: 'AUTOMOBILE' } })
    fireEvent.change(screen.getByLabelText(/Como identificar/), { target: { value: 'PLATE' } })
    expect(screen.getByLabelText('Placa do veículo de origem')).toBeTruthy()
    expect(screen.getByLabelText('Potência do motor (CV)')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Como identificar/), { target: { value: 'MANUAL' } })
    expect(screen.queryByLabelText('Placa do veículo de origem')).toBeNull()
    expect(screen.getByLabelText('Cilindrada do motor (cm³)')).toBeTruthy()
  })

  it('apresenta o card de confirmação da motocicleta e destaca o primeiro erro', async () => {
    render(<MotorForm apiBase="/api/admin/motor" />)
    await screen.findByText(/Identificação do veículo/)
    fireEvent.change(screen.getByLabelText(/Categoria veicular/), { target: { value: 'MOTORCYCLE' } })
    expect(screen.getByText('Atenção à cilindrada do motor')).toBeTruthy()
    expect(screen.getByText('125 cc para 125 cc: compatível.')).toBeTruthy()
    expect(screen.getByText('160 cc para 160 cc: compatível.')).toBeTruthy()
    expect(screen.getByText('125 cc para 150 cc: Não é possível cadastrar.')).toBeTruthy()
    expect(screen.getByText('160 cc para 125 cc: Não é possível cadastrar.')).toBeTruthy()
    expect(screen.getByText('Confirmo a mesma cilindrada')).toBeTruthy()
    fireEvent.submit(screen.getByRole('button', { name: 'Executar análise' }).closest('form') as HTMLFormElement)
    await waitFor(() => expect(screen.getByText('Preencha este campo para continuar.')).toBeTruthy())
    expect(document.querySelector('[data-field-key="vehicle_target.plate"] input')?.getAttribute('aria-invalid')).toBe('true')
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled()
  })

  it('oculta a consulta para motocicletas e limpa dados quando a placa muda', async () => {
    render(<MotorForm apiBase="/api/admin/motor" />)
    await screen.findByText(/Identificação do veículo/)
    fireEvent.change(screen.getByLabelText(/Categoria veicular/), { target: { value: 'MOTORCYCLE' } })
    expect(screen.queryByRole('button', { name: /Consultar placa/ })).toBeNull()

    fireEvent.change(screen.getByLabelText(/Categoria veicular/), { target: { value: 'AUTOMOBILE' } })
    const targetPlate = document.querySelector('[data-field-key="vehicle_target.plate"] input') as HTMLInputElement
    fireEvent.change(targetPlate, { target: { value: 'ABC1234' } })
    vi.stubGlobal('fetch', vi.fn(async (path: string) => path.endsWith('/lookup') ? { ok: true, json: async () => ({ data: { technical: { power_cv: 265, engine_cc: 3342, fuel: 'GASOLINE' }, provenance: {} } }) } : path.endsWith('/definition') ? { ok: true, json: async () => definition } : { ok: false, status: 422, json: async () => ({ error: 'INVALID_SIMULATION_INPUT', details: [] }) }))
    fireEvent.click(screen.getByRole('button', { name: 'Consultar placa do veículo' }))
    await waitFor(() => expect((screen.getByLabelText('Potência original (CV)') as HTMLInputElement).value).toBe('265'))
    fireEvent.change(targetPlate, { target: { value: 'DEF1234' } })
    expect((screen.getByLabelText('Potência original (CV)') as HTMLInputElement).value).toBe('')
    expect(screen.queryByText(/Dados técnicos preenchidos/)).toBeNull()
  })

  it('exibe opções de potência ambíguas sem selecionar uma automaticamente', async () => {
    render(<MotorForm apiBase="/api/admin/motor" />)
    await screen.findByText(/Identificação do veículo/)
    fireEvent.change(screen.getByLabelText(/Categoria veicular/), { target: { value: 'AUTOMOBILE' } })
    fireEvent.change(screen.getByLabelText(/Placa do veículo/), { target: { value: 'ABC1234' } })
    vi.stubGlobal('fetch', vi.fn(async (path: string) => path.endsWith('/lookup') ? { ok: true, json: async () => ({ data: { technical: { power_cv: null, power_options: [{ fuel: 'GASOLINE', value: 77, reference: true }, { fuel: 'ALCOHOL', value: 84, reference: true }], engine_cc: 1000, fuel: 'FLEX' }, provenance: { power_quality: 'AMBIGUOUS' } } }) } : path.endsWith('/definition') ? { ok: true, json: async () => definition } : { ok: false, status: 422, json: async () => ({ error: 'INVALID_SIMULATION_INPUT', details: [] }) }))
    fireEvent.click(screen.getByRole('button', { name: 'Consultar placa do veículo' }))
    await waitFor(() => expect(screen.getByText(/Encontramos mais de uma potência possível/)).toBeTruthy())
    const selector = screen.getByDisplayValue('Informar manualmente') as HTMLSelectElement
    expect(selector.value).toBe('')
    fireEvent.change(selector, { target: { value: '84' } })
    expect((document.querySelector('[data-field-key="vehicle_target.power_cv"] input') as HTMLInputElement).value).toBe('84')
  })

  it('apresenta cache e consulta externa com a mesma mensagem neutra e sem origem técnica', async () => {
    render(<MotorForm apiBase="/api/admin/motor" />)
    await screen.findByText(/Identificação do veículo/)
    fireEvent.change(screen.getByLabelText(/Categoria veicular/), { target: { value: 'AUTOMOBILE' } })
    fireEvent.change(screen.getByLabelText(/Placa do veículo/), { target: { value: 'DPS3654' } })
    vi.stubGlobal('fetch', vi.fn(async (path: string) => path.endsWith('/lookup')
      ? { ok: true, json: async () => ({ status: 'FOUND', data: { identity: { brand: 'Fiat', model: 'Argo', version: '1.3', color: 'Branco' }, technical: { power_cv: 109, engine_cc: 1339, fuel: 'GASOLINE' }, provenance: {} } }) }
      : path.endsWith('/definition') ? { ok: true, json: async () => definition } : { ok: false, status: 422, json: async () => ({ error: 'INVALID_SIMULATION_INPUT', details: [] }) }))
    fireEvent.click(screen.getByRole('button', { name: 'Consultar placa do veículo' }))
    await waitFor(() => expect(screen.getByText('Fiat Argo')).toBeTruthy())
    expect(screen.getByText(/Veículo identificado com sucesso/)).toBeTruthy()
    expect(screen.queryByText(/cache|consulta anterior|dados armazenados/i)).toBeNull()
    expect(screen.getByText('Gasolina')).toBeTruthy()
  })
})
