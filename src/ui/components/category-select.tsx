import { FOOD_CATEGORIES } from '../../data/foods.generated'

interface CategorySelectProps {
  value: string
  onChange: (category: string) => void
}

export function CategorySelect({ value, onChange }: CategorySelectProps) {
  return (
    <select
      aria-label="Catégorie"
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
    >
      <option value="">Toutes catégories</option>
      {FOOD_CATEGORIES.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  )
}
