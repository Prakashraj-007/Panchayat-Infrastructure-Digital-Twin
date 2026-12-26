import { conditionColor, conditionLabel, conditions } from '../labels'

export function ConditionKey() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Condition colours">
      {conditions.map((c) => (
        <li key={c} className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: conditionColor[c] }} aria-hidden /> {conditionLabel[c]}
        </li>
      ))}
    </ul>
  )
}
