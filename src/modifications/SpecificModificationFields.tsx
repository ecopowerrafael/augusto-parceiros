import { ReactNode } from 'react'
import { ModificationEntry } from '../suspension/ModificationList'
import { ColorChangeFields } from './ColorChangeFields'
import { WheelsTiresFields } from './WheelsTiresFields'
import { GnvFields } from './GnvFields'
import { FuelChangeFields } from './FuelChangeFields'
import { ArmorFields } from './ArmorFields'
import { EnginePerformanceFields } from './EnginePerformanceFields'
import { CollectionFields } from './CollectionFields'
import { CompetitionFields } from './CompetitionFields'
import { AccessibilityFields } from './AccessibilityFields'
import { DrivingSchoolFields } from './DrivingSchoolFields'
import { PassengerCapacityFields } from './PassengerCapacityFields'
import { BodyChangeFields } from './BodyChangeFields'
import { ChassisChangeFields } from './ChassisChangeFields'
import { AxleChangeFields } from './AxleChangeFields'
import { MotorhomeFields } from './MotorhomeFields'
import { LoadDeviceFields } from './LoadDeviceFields'
import { OtherSpeciesFields } from './OtherSpeciesFields'

export function renderSpecificModificationFields(entry: ModificationEntry, onChange: (value: Partial<ModificationEntry>) => void, availableCodes?: string[]): ReactNode {
  if (entry.code === 'COLOR_CHANGE' || entry.code === 'WRAPPING') return <ColorChangeFields entry={entry} onChange={onChange} availableCodes={availableCodes} />
  if (entry.code === 'WHEELS_TIRES') return <WheelsTiresFields entry={entry} onChange={onChange} />
  if (entry.code === 'GNV_INSTALLATION' || entry.code === 'GNV_REMOVAL') return <GnvFields entry={entry} onChange={onChange} />
  if (entry.code === 'FUEL_CHANGE') return <FuelChangeFields entry={entry} onChange={onChange} />
  if (entry.code === 'SECURITY_ARMOR_INSTALLATION' || entry.code === 'SECURITY_ARMOR_REMOVAL') return <ArmorFields entry={entry} onChange={onChange} />
  if (entry.code === 'POWER_CHANGE' || entry.code === 'CYLINDER_CHANGE') return <EnginePerformanceFields entry={entry} onChange={onChange} />
  if (entry.code === 'SPECIES_COLLECTION') return <CollectionFields entry={entry} onChange={onChange} />
  if (entry.code === 'SPECIES_COMPETITION') return <CompetitionFields entry={entry} onChange={onChange} />
  if (entry.code === 'PCD_ADAPTATION') return <AccessibilityFields entry={entry} onChange={onChange} />
  if (entry.code === 'DRIVING_SCHOOL_CONTROLS_INSTALLATION' || entry.code === 'DRIVING_SCHOOL_CONTROLS_REMOVAL') return <DrivingSchoolFields entry={entry} onChange={onChange} />
  if (entry.code === 'PASSENGER_CAPACITY_CHANGE') return <PassengerCapacityFields entry={entry} onChange={onChange} />
  if (entry.code === 'BODY_CHANGE') return <BodyChangeFields entry={entry} onChange={onChange} />
  if (entry.code === 'CHASSIS_LENGTHENING' || entry.code === 'CHASSIS_SHORTENING') return <ChassisChangeFields entry={entry} onChange={onChange} />
  if (entry.code === 'AXLE_ADDITION') return <AxleChangeFields entry={entry} onChange={onChange} />
  if (entry.code === 'MOTORHOME_CONVERSION') return <MotorhomeFields entry={entry} onChange={onChange} />
  if (entry.code === 'LOAD_DEVICE_CHANGE') return <LoadDeviceFields entry={entry} onChange={onChange} />
  if (entry.code === 'SPECIES_OTHER') return <OtherSpeciesFields entry={entry} onChange={onChange} />
  return null
}
