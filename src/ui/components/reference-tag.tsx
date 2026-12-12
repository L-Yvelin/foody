import { REFERENCE_KINDS, SOURCES, type GoalReference } from '../../domain/sources'

export function referenceSummary(reference: GoalReference): string {
  const parts = [
    REFERENCE_KINDS[reference.kind].description,
    reference.source && SOURCES[reference.source].short,
    reference.locator,
    reference.note,
  ]
  return parts.filter(Boolean).join(' · ')
}

export function ReferenceTag({ reference }: { reference: GoalReference }) {
  const source = reference.source ? ` ${SOURCES[reference.source].short}` : ''
  return (
    <span class="reference-tag" title={referenceSummary(reference)}>
      {REFERENCE_KINDS[reference.kind].label}
      {source}
    </span>
  )
}
