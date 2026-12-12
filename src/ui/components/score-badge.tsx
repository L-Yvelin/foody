import type { ScoreTone } from '../../domain/scoring'

interface ScoreBadgeProps {
  tone: ScoreTone
  large?: boolean
  children: string | number
}

export function ScoreBadge({ tone, large = false, children }: ScoreBadgeProps) {
  return <span class={`score-badge tone-${tone}${large ? ' score-badge-large' : ''}`}>{children}</span>
}
