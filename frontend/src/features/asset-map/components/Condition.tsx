import { ConditionBadge } from '@/shared/components/ui'
import type { Condition as Level } from '@/shared/types'

export function Condition({ value }: { value: Level | null }) {
  return value ? <ConditionBadge condition={value} /> : <span className="shrink-0 text-sm text-muted">Not inspected</span>
}
