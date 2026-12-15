import { useRef } from 'preact/hooks'

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps {
  label: string
  placeholder: string
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
}

export function SelectField({ label, placeholder, value, options, onChange }: SelectFieldProps) {
  const select = useRef<HTMLSelectElement>(null)
  return (
    <span class="select-field">
      <select
        ref={select}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {value !== '' && (
        <button
          type="button"
          class="select-clear"
          aria-label={`Retirer le filtre : ${label}`}
          title="Retirer ce filtre"
          onClick={() => {
            onChange('')
            select.current?.focus()
          }}
        >
          ✕
        </button>
      )}
    </span>
  )
}
