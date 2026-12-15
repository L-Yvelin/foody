import { NUTRIENTS, NUTRIENT_KEYS, type NutrientKey } from '../../domain/nutrients'
import { SelectField } from './select-field'

interface NutrientSelectProps {
  value: NutrientKey | null
  onChange: (nutrient: NutrientKey | null) => void
}

const NUTRIENT_OPTIONS = NUTRIENT_KEYS.map((key) => ({ value: key, label: NUTRIENTS[key].label }))

export function NutrientSelect({ value, onChange }: NutrientSelectProps) {
  return (
    <SelectField
      label="Nutriment"
      placeholder="Tous nutriments"
      value={value ?? ''}
      options={NUTRIENT_OPTIONS}
      onChange={(selected) => onChange((selected || null) as NutrientKey | null)}
    />
  )
}
