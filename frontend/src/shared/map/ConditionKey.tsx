import { conditionColor, conditionLabel, conditions, notInspectedColor } from '../labels'

export function ConditionKey({ notInspected = false }: { notInspected?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Condition colours">
      {conditions.map((c) => (
        <li key={c} className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: conditionColor[c] }} aria-hidden /> {conditionLabel[c]}
        </li>
      ))}
      {notInspected && (
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: notInspectedColor }} aria-hidden /> Not inspected
        </li>
      )}
    </ul>
  )
}
