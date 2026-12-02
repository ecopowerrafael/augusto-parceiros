import { DescriptionField, detailsOf, InvoiceSelect, ModificationFieldProps, updater, YesNoUnknownSelect } from './ModificationInvoiceFields'

const vehicleTypes = [['AUTOMOBILE', 'Automóvel'], ['UTILITY', 'Utilitário'], ['TRUCK', 'Caminhão'], ['BUS', 'Ônibus'], ['MOTORCYCLE', 'Motocicleta'], ['TRACTOR', 'Trator']] as const
const species = [['PASSENGER', 'Passageiros'], ['CARGO', 'Carga'], ['MIXED', 'Misto'], ['SPECIAL', 'Especial'], ['COLLECTION', 'Coleção'], ['COMPETITION', 'Competição']] as const
const bodies = [['SEDAN', 'Sedã'], ['HATCHBACK', 'Hatch'], ['PICKUP', 'Caminhonete'], ['VAN', 'Van'], ['FURGON', 'Furgão'], ['MINIBUS', 'Micro-ônibus'], ['BUS', 'Ônibus'], ['TRUCK_BODY', 'Carroceria de carga'], ['FLATBED', 'Carroceria aberta'], ['TANK', 'Tanque'], ['OTHER', 'Outra — análise manual']] as const
const transitions = [['UTILITY_TO_CARGO', 'Utilitário para carga'], ['CARGO_TO_UTILITY', 'Carga para utilitário'], ['OTHER', 'Outra transição — análise manual']] as const

function SelectField({ label, value, options, onChange, required = true }: { label: string; value: unknown; options: readonly (readonly [string, string])[]; onChange: (value: string) => void; required?: boolean }) {
  return <label className="builder-field"><span>{label}{required ? ' *' : ''}</span><select value={String(value || '')} onChange={(event) => onChange(event.target.value)}><option value="">Selecione</option>{options.map(([optionValue, optionLabel]) => <option value={optionValue} key={optionValue}>{optionLabel}</option>)}</select></label>
}

export function BodyChangeFields({ entry, onChange }: ModificationFieldProps) {
  const d = detailsOf(entry)
  const update = updater(entry, onChange)
  return <div className="modification-specific-fields">
    <SelectField label="Tipo de veículo" value={d.vehicle_type} options={vehicleTypes} onChange={(value) => update('vehicle_type', value)} />
    <SelectField label="Espécie atual" value={d.current_species} options={species} onChange={(value) => update('current_species', value)} />
    <SelectField label="Carroceria atual" value={d.current_body_type} options={bodies} onChange={(value) => update('current_body_type', value)} />
    <SelectField label="Espécie pretendida" value={d.intended_species} options={species} onChange={(value) => update('intended_species', value)} />
    <SelectField label="Nova carroceria" value={d.new_body_type} options={bodies} onChange={(value) => update('new_body_type', value)} />
    <SelectField label="Transição de classificação" value={d.body_transition_code} options={transitions} onChange={(value) => update('body_transition_code', value)} />
    <SelectField label="Condição da carroceria" value={d.body_condition} options={[['NEW', 'Nova'], ['USED', 'Usada'], ['REFURBISHED', 'Reformada'], ['NOT_ACQUIRED', 'Ainda não adquirida']]} onChange={(value) => update('body_condition', value)} />
    <label className="builder-field"><span>Ano/data de fabricação do equipamento, quando relevante</span><input value={String(d.body_manufacture_date || '')} onChange={(event) => update('body_manufacture_date', event.target.value)} /></label>
    <InvoiceSelect label="Nota fiscal da carroceria" parts value={d.body_invoice} onChange={(value) => update('body_invoice', value)} />
    <InvoiceSelect label="Nota fiscal do serviço" value={d.service_invoice} onChange={(value) => update('service_invoice', value)} />
    <YesNoUnknownSelect label="Possui documentação de homologação da carroceria, quando aplicável?" value={d.homologation_document} onChange={(value) => update('homologation_document', value)} />
    <DescriptionField label="Observações e exceções" value={d.complementary_description} onChange={(value) => update('complementary_description', value)} />
  </div>
}
