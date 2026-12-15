import { FOOD_CATEGORIES } from '../../data/foods.generated'
import { SelectField } from './select-field'

interface CategorySelectProps {
  value: string
  onChange: (category: string) => void
}

const CATEGORY_OPTIONS = FOOD_CATEGORIES.map((name) => ({ value: name, label: name }))

export function CategorySelect({ value, onChange }: CategorySelectProps) {
  return (
    <SelectField
      label="Filtrer par catégorie"
      placeholder="Filtrer par catégorie"
      value={value}
      options={CATEGORY_OPTIONS}
      onChange={onChange}
    />
  )
}
