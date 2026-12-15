import { NUTRIENTS, NUTRIENT_KEYS, type NutrientKey } from '../../domain/nutrients'

interface NutrientSelectProps {
  value: NutrientKey | null
  onChange: (nutrient: NutrientKey | null) => void
}

export function NutrientSelect({ value, onChange }: NutrientSelectProps) {
  return (
    <select
      aria-label="Classer par nutriment"
      value={value ?? ''}
      onChange={(event) => onChange((event.currentTarget.value || null) as NutrientKey | null)}
    >
      <option value="">Classer par nutriment…</option>
      {NUTRIENT_KEYS.map((key) => (
        <option key={key} value={key}>
          {NUTRIENTS[key].label}
        </option>
      ))}
    </select>
  )
}
