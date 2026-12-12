export function formatNumber(value: number): string {
  return Number(value.toPrecision(3)).toLocaleString('fr-FR')
}

export function formatInteger(value: number): string {
  return value.toLocaleString('fr-FR')
}

export function formatDecimal(value: number): string {
  return String(value).replace('.', ',')
}

export function formatDateTime(isoDate: string): string {
  return new Date(isoDate).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
}

export const NOT_AVAILABLE = 'n.d.'

export function formatOptionalNumber(value: number | null): string {
  return value === null ? NOT_AVAILABLE : formatNumber(value)
}
