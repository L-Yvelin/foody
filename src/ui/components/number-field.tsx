import { useState } from 'preact/hooks'

interface NumberFieldProps {
  value: number
  onChange: (value: number) => void
  normalize: (typed: number) => number
  id?: string
  class?: string
  min?: number
  max?: number
  step?: number
  'aria-label'?: string
}

interface Draft {
  text: string
  committed: number
}

export function NumberField({ value, onChange, normalize, ...inputProps }: NumberFieldProps) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const text = draft?.committed === value ? draft.text : String(value)
  return (
    <input
      {...inputProps}
      type="number"
      inputMode="decimal"
      value={text}
      onInput={(event) => {
        const typed = event.currentTarget.value
        const committed = normalize(Number(typed))
        setDraft({ text: typed, committed })
        onChange(committed)
      }}
      onBlur={() => setDraft(null)}
    />
  )
}
