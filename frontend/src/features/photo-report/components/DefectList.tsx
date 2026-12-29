import { useState } from 'react'
import { Button, Field, Select } from '@/shared/components/ui'
import type { Defect, DefectKind } from '../api'
import { defectKinds, defectLabel } from '../defects'

const MOST = 100 // the backend accepts no more

/** Without `onChange` the list is read only. `onMark` starts marking the photo; leave it out when there is no photo to mark. */
export function DefectList({ defects, onChange, onMark }: { defects: Defect[]; onChange?: (defects: Defect[]) => void; onMark?: (kind: DefectKind) => void }) {
  const [kind, setKind] = useState<DefectKind>('D40')
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">Defects</h3>
      {defects.length ? (
        <ol className="divide-y divide-line rounded-md border border-line">
          {defects.map((d, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-3 py-2">
              <span>
                <span className="font-medium">{i + 1}. {defectLabel[d.kind]}</span>
                <span className="block text-sm text-muted">
                  {d.confidence === null ? 'Added by staff' : `Suggested by AI, ${Math.round(d.confidence * 100)}% sure`}
                  {!d.box && '. Not marked on the photo'}
                </span>
              </span>
              {onChange && (
                <Button variant="secondary" aria-label={`Remove ${i + 1}, ${defectLabel[d.kind]}`} onClick={() => onChange(defects.filter((_, n) => n !== i))}>Remove</Button>
              )}
            </li>
          ))}
        </ol>
      ) : <p className="text-muted">No defects marked.</p>}
      {onChange && (
        <div className="space-y-2">
          <Field label="Add a defect">
            <Select value={kind} onChange={(e) => setKind(e.target.value as DefectKind)}>
              {defectKinds.map((k) => <option key={k} value={k}>{defectLabel[k]}</option>)}
            </Select>
          </Field>
          <div className="flex flex-wrap gap-2">
            {onMark && <Button variant="secondary" disabled={defects.length >= MOST} onClick={() => onMark(kind)}>Mark on the photo</Button>}
            <Button variant="secondary" disabled={defects.length >= MOST} onClick={() => onChange([...defects, { kind, confidence: null, box: null }])}>Add without marking</Button>
          </div>
        </div>
      )}
    </div>
  )
}
