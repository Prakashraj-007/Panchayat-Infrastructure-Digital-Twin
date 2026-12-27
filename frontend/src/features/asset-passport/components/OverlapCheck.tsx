import { OverlapList } from '@/shared/components/OverlapList'
import { Field, Loaded, TextArea } from '@/shared/components/ui'
import type { Overlap } from '@/shared/types'

/** Warnings inside a form, and the `reason` field the backend needs when there are any. */
export function OverlapCheck({ result }: { result: { data?: Overlap[]; error?: string } }) {
  return (
    <>
      <div className="rounded-md border border-line bg-white p-4">
        <p className="mb-3 font-semibold">Duplicate work and warranty check</p>
        <Loaded result={result}>
          {(overlaps) => (overlaps.length ? <OverlapList overlaps={overlaps} /> : <p className="text-muted">Nothing found.</p>)}
        </Loaded>
      </div>
      {!!result.data?.length && <Field label="Why is this work still needed?"><TextArea name="reason" required maxLength={1000} /></Field>}
    </>
  )
}
