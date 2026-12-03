import { ModificationEntry } from '../suspension/ModificationList'
import { WheelsTiresConditionalFields } from './WheelsTiresConditionalFields'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function WheelsTiresFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => onChange({ details: { ...details, [key]: value }, compliance: key === 'compliance' ? value : entry.compliance })
  return <div className="modification-specific-fields"><WheelsTiresConditionalFields details={details} onChange={update} /></div>
}
